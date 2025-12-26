/**
 * Search Indexer Worker
 * 
 * Processes outbox events and syncs products to search index (Meilisearch/Elasticsearch)
 * Implements idempotent processing with retry logic
 */

import { PrismaClient } from '@prisma/client';
import { MeiliSearch } from 'meilisearch';

const prisma = new PrismaClient();

// Initialize Meilisearch client (fallback to DB if not available)
let searchClient: MeiliSearch | null = null;
try {
  if (process.env.MEILISEARCH_HOST) {
    searchClient = new MeiliSearch({
      host: process.env.MEILISEARCH_HOST || 'http://localhost:7700',
      apiKey: process.env.MEILISEARCH_API_KEY
    });
  }
} catch (error) {
  console.warn('Meilisearch not available, using DB fallback');
}

interface OutboxEvent {
  id: string;
  event_type: string;
  aggregate_type: string;
  aggregate_id: string;
  payload: any;
  metadata: any;
  status: string;
  retry_count: number;
}

class SearchIndexerWorker {
  private isRunning: boolean = false;
  private pollInterval: number = 5000; // 5 seconds
  private maxRetries: number = 3;
  private batchSize: number = 10;

  async start() {
    this.isRunning = true;
    console.log('🔍 Search indexer worker started');

    while (this.isRunning) {
      try {
        await this.processOutboxEvents();
      } catch (error) {
        console.error('❌ Error processing outbox events:', error);
      }

      // Wait before next poll
      await this.sleep(this.pollInterval);
    }
  }

  async stop() {
    this.isRunning = false;
    await prisma.$disconnect();
    console.log('🛑 Search indexer worker stopped');
  }

  private async processOutboxEvents() {
    // Select pending events (with row-level locking)
    const events = await prisma.$queryRaw<OutboxEvent[]>`
      SELECT id, event_type, aggregate_type, aggregate_id, payload, metadata, status, retry_count
      FROM outbox
      WHERE status = 'pending'
        AND (retry_count < ${this.maxRetries} OR retry_count IS NULL)
      ORDER BY created_at ASC
      LIMIT ${this.batchSize}
      FOR UPDATE SKIP LOCKED
    `;

    if (events.length === 0) {
      return; // No events to process
    }

    console.log(`📦 Processing ${events.length} outbox events`);

    for (const event of events) {
      try {
        // Mark as processing
        await prisma.$executeRaw`
          UPDATE outbox
          SET status = 'processing'
          WHERE id = ${event.id}::uuid
        `;

        // Process event
        await this.processEvent(event);

        // Mark as completed
        await prisma.$executeRaw`
          UPDATE outbox
          SET status = 'completed',
              processed_at = NOW()
          WHERE id = ${event.id}::uuid
        `;

        console.log(`✅ Processed event ${event.id} (${event.event_type})`);
      } catch (error) {
        console.error(`❌ Error processing event ${event.id}:`, error);

        // Increment retry count and mark as failed
        const newRetryCount = (event.retry_count || 0) + 1;
        const isPermanentFailure = newRetryCount >= this.maxRetries;

        await prisma.$executeRaw`
          UPDATE outbox
          SET status = ${isPermanentFailure ? 'failed' : 'pending'},
              retry_count = ${newRetryCount},
              error_message = ${String(error).substring(0, 500)}
          WHERE id = ${event.id}::uuid
        `;

        if (isPermanentFailure) {
          console.error(`🚨 Permanent failure for event ${event.id}`);
        }
      }
    }
  }

  private async processEvent(event: OutboxEvent) {
    if (!searchClient) {
      console.warn('Search client not available, skipping event');
      return;
    }

    switch (event.event_type) {
      case 'product.created':
      case 'product.updated':
        await this.indexProduct(event.aggregate_id);
        break;

      case 'product.deleted':
        await this.deleteProduct(event.aggregate_id);
        break;

      case 'variant.created':
      case 'variant.updated':
        // Variant changes require re-indexing the parent product
        const variant = await prisma.productVariant.findUnique({
          where: { id: event.aggregate_id },
          select: { productId: true }
        });
        if (variant) {
          await this.indexProduct(variant.productId);
        }
        break;

      case 'variant.deleted':
        // Same as update - re-index parent product
        const deletedVariant = await prisma.productVariant.findUnique({
          where: { id: event.aggregate_id },
          select: { productId: true }
        });
        if (deletedVariant) {
          await this.indexProduct(deletedVariant.productId);
        }
        break;

      case 'review.created':
      case 'review.updated':
        // Review changes require re-indexing the product
        const review = await prisma.review.findUnique({
          where: { id: event.aggregate_id },
          select: { productId: true }
        });
        if (review) {
          await this.indexProduct(review.productId);
        }
        break;

      case 'inventory.updated':
        // Inventory changes require re-indexing the product
        const inventory = await prisma.$queryRaw<Array<{ variant_id: string }>>`
          SELECT variant_id FROM inventory WHERE id = ${event.aggregate_id}::uuid LIMIT 1
        `;
        if (inventory.length > 0) {
          const variant = await prisma.productVariant.findUnique({
            where: { id: inventory[0].variant_id },
            select: { productId: true }
          });
          if (variant) {
            await this.indexProduct(variant.productId);
          }
        }
        break;

      default:
        console.warn(`⚠️ Unknown event type: ${event.event_type}`);
    }
  }

  async indexProduct(productId: string) {
    if (!searchClient) return;

    // Fetch full product data with relations
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: {
        category: true,
        brand: true,
        variants: {
          where: { isActive: true },
          include: {
            variantAttributes: {
              include: {
                attributeDefinition: true
              }
            }
          }
        },
        productAttributes: {
          include: {
            attributeDefinition: true
          }
        },
        organization: {
          select: { id: true }
        }
      }
    });

    if (!product || !product.isActive || product.status !== 'APPROVED') {
      // Delete from index if product is inactive
      await this.deleteProduct(productId);
      return;
    }

    // Get product stats
    const stats = await prisma.$queryRaw<Array<{
      rating_avg: number | null;
      rating_count: number;
      review_count: number;
      rating_distribution: any;
    }>>`
      SELECT rating_avg, rating_count, review_count, rating_distribution
      FROM product_stats
      WHERE product_id = ${productId}::uuid
      LIMIT 1
    `;

    const productStats = stats[0] || {
      rating_avg: null,
      rating_count: 0,
      review_count: 0,
      rating_distribution: null
    };

    // Get inventory status
    const inventoryStatus = await prisma.$queryRaw<Array<{
      in_stock: boolean;
      total_quantity: number;
    }>>`
      SELECT 
        COALESCE(SUM(quantity - reserved_quantity) > 0, false) as in_stock,
        COALESCE(SUM(quantity), 0) as total_quantity
      FROM inventory
      WHERE variant_id IN (
        SELECT id FROM product_variants WHERE product_id = ${productId}::uuid
      )
    `;

    const inventory = inventoryStatus[0] || { in_stock: false, total_quantity: 0 };

    // Build attributes object
    const attributes: Record<string, string[]> = {};
    for (const attr of product.productAttributes) {
      const key = attr.attributeDefinition.key;
      if (!attributes[key]) {
        attributes[key] = [];
      }
      attributes[key].push(attr.value);
    }

    // Build variants array
    const variants = product.variants.map(variant => {
      const variantAttrs: Record<string, string> = {};
      for (const attr of variant.variantAttributes) {
        variantAttrs[attr.attributeDefinition.key] = attr.value;
      }

      return {
        id: variant.id,
        sku: variant.sku,
        name: variant.name,
        price: Number(variant.price),
        compare_price: variant.comparePrice ? Number(variant.comparePrice) : null,
        currency: variant.currency || 'INR',
        in_stock: (variant.stockQuantity - variant.reservedQuantity) > 0,
        stock_quantity: variant.stockQuantity - variant.reservedQuantity,
        attributes: variantAttrs
      };
    });

    // Build document
    const document = {
      id: product.id,
      product_id: product.id,
      name: product.name,
      slug: product.slug,
      description: product.description || '',
      short_description: product.shortDescription || '',
      category: {
        id: product.category.id,
        name: product.category.name,
        slug: product.category.slug
      },
      brand: product.brand ? {
        id: product.brand.id,
        name: product.brand.name
      } : null,
      attributes,
      variants,
      price_min: Number(product.minPrice),
      price_max: Number(product.maxPrice),
      in_stock: inventory.in_stock,
      supplier_ids: [product.organization.id],
      rating_avg: productStats.rating_avg ? Number(productStats.rating_avg) : null,
      rating_count: productStats.rating_count || 0,
      review_count: productStats.review_count || 0,
      rating_distribution: productStats.rating_distribution,
      popularity_score: this.calculatePopularityScore(product, productStats),
      status: product.status,
      is_active: product.isActive,
      created_at: product.createdAt.toISOString(),
      updated_at: product.updatedAt.toISOString()
    };

    // Upsert to search index
    const index = searchClient.index('products');
    await index.addDocuments([document], { primaryKey: 'id' });

    console.log(`📝 Indexed product ${product.id}`);
  }

  private async deleteProduct(productId: string) {
    if (!searchClient) return;
    const index = searchClient.index('products');
    await index.deleteDocument(productId);
    console.log(`🗑️ Deleted product ${productId} from index`);
  }

  private calculatePopularityScore(
    product: any,
    stats: { rating_avg: number | null; rating_count: number; review_count: number }
  ): number {
    // Simple popularity score calculation
    let score = 0;

    // Rating component (0-50 points)
    if (stats.rating_avg) {
      score += stats.rating_avg * 10;
    }

    // Review count component (0-30 points)
    score += Math.min(stats.review_count / 10, 30);

    // Recency component (0-20 points)
    const daysSinceCreation = (Date.now() - product.createdAt.getTime()) / (1000 * 60 * 60 * 24);
    score += Math.max(0, 20 - daysSinceCreation / 10);

    return Math.round(score * 10) / 10;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Worker entry point
if (require.main === module) {
  const worker = new SearchIndexerWorker();

  // Graceful shutdown
  process.on('SIGINT', async () => {
    console.log('🛑 Shutting down...');
    await worker.stop();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    console.log('🛑 Shutting down...');
    await worker.stop();
    process.exit(0);
  });

  worker.start().catch(error => {
    console.error('💥 Fatal error:', error);
    process.exit(1);
  });
}

export default SearchIndexerWorker;


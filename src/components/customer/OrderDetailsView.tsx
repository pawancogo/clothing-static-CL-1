'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import { Truck, MapPin, CreditCard, Download, RotateCcw, ShoppingCart, Ban, Package2 } from 'lucide-react';
import Link from 'next/link';
import { getUnifiedListItemHover } from '@/lib/ui-hover-effects';

interface OrderDetailsViewProps {
  order: any;
}

export function OrderDetailsView({ order }: OrderDetailsViewProps) {
  const router = useRouter();
  const [isCancelling, setIsCancelling] = useState(false);
  const [isReordering, setIsReordering] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'DELIVERED':
        return 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300';
      case 'SHIPPED':
        return 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300';
      case 'CANCELLED':
        return 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300';
      case 'CONFIRMED':
      case 'PROCESSING':
        return 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300';
      case 'PENDING':
        return 'bg-purple-100 dark:bg-purple-900/30 text-purple-800 dark:text-purple-300';
      default:
        return 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300';
    }
  };

  const canReturn = order.status === 'DELIVERED' && order.paymentStatus === 'PAID';
  const canCancel = ['PENDING', 'CONFIRMED', 'PROCESSING'].includes(order.status);

  const handleCancelOrder = async () => {
    setIsCancelling(true);
    try {
      const response = await fetch(`/api/customer/orders/${order.id}/cancel`, {
        method: 'POST',
        credentials: 'include',
      });
      if (response.ok) {
        toast.success('Order cancelled');
        router.refresh();
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to cancel order');
      }
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsCancelling(false);
    }
  };

  const handleReorder = async () => {
    setIsReordering(true);
    try {
      const response = await fetch(`/api/customer/orders/${order.id}/reorder`, {
        method: 'POST',
        credentials: 'include',
      });
      if (response.ok) {
        toast.success('Items added to cart');
        router.push('/customer/cart');
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to reorder items');
      }
    } catch {
      toast.error('An error occurred');
    } finally {
      setIsReordering(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Order Details</h1>
          <p className="mt-2 text-gray-600 dark:text-gray-400">Order #{order.orderNumber}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {canReturn && (
            <Link
              href={`/customer/returns?orderId=${order.id}`}
              className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-white/20 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Return Items
            </Link>
          )}
          <Link
            href={`/customer/orders/${order.id}/invoice`}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-white/20 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 transition-colors"
          >
            <Download className="h-4 w-4 mr-2" />
            Invoice
          </Link>
          <button
            onClick={handleReorder}
            disabled={isReordering}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-white/20 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-white/5 hover:bg-gray-50 dark:hover:bg-white/10 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            {isReordering ? 'Adding...' : 'Reorder'}
          </button>
          {canCancel && (
            <button
              onClick={handleCancelOrder}
              disabled={isCancelling}
              className="inline-flex items-center px-4 py-2 border border-red-300 dark:border-red-500/50 rounded-lg text-sm font-medium text-red-600 dark:text-red-400 bg-white dark:bg-red-900/20 hover:bg-red-50 dark:hover:bg-red-900/30 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Ban className="h-4 w-4 mr-2" />
              {isCancelling ? 'Cancelling...' : 'Cancel Order'}
            </button>
          )}
        </div>
      </div>

      {/* Order Group Info (if part of a group) */}
      {order.orderGroup && (
        <div className="bg-indigo-50 dark:bg-indigo-900/20 border border-indigo-200 dark:border-indigo-500/30 rounded-lg p-6">
          <div className="flex items-start gap-3">
            <Package2 className="h-5 w-5 text-indigo-600 dark:text-indigo-400 mt-0.5" />
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-indigo-900 dark:text-indigo-300 mb-2">
                Part of Order Group #{order.orderGroup.groupNumber}
              </h3>
              <p className="text-sm text-indigo-700 dark:text-indigo-300 mb-4">
                This order is part of a group with {order.orderGroup.orders.length} order{order.orderGroup.orders.length > 1 ? 's' : ''} from different suppliers. 
                Each order may arrive on different dates.
              </p>
              <div className="space-y-2">
                {order.orderGroup.orders.map((ogOrder: any) => (
                  <Link
                    key={ogOrder.id}
                    href={`/customer/orders/${ogOrder.id}`}
                    className={`block p-3 rounded-lg border transition-colors ${
                      ogOrder.id === order.id
                        ? 'bg-indigo-100 dark:bg-indigo-900/40 border-indigo-300 dark:border-indigo-500/50'
                        : 'bg-white dark:bg-white/5 border-indigo-200 dark:border-indigo-500/30 hover:bg-indigo-50 dark:hover:bg-indigo-900/30'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-indigo-900 dark:text-indigo-300">
                          Order #{ogOrder.orderNumber}
                          {ogOrder.id === order.id && (
                            <span className="ml-2 text-xs text-indigo-600 dark:text-indigo-400">(Current)</span>
                          )}
                        </p>
                        <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1">{ogOrder.organization.name}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-semibold text-indigo-900 dark:text-indigo-300">
                          ₹{ogOrder.total.toLocaleString('en-IN')}
                        </p>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium mt-1 ${
                          ogOrder.status === 'DELIVERED' ? 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300' :
                          ogOrder.status === 'SHIPPED' ? 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300' :
                          'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300'
                        }`}>
                          {ogOrder.status}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Status Timeline */}
      <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Order Status</h2>
        <div className="flex items-center gap-4 flex-wrap">
          <span className={`inline-flex items-center px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(order.status)}`}>
            {order.status}
          </span>
          <span className="text-sm text-gray-600 dark:text-gray-400">
            Placed on {new Date(order.createdAt).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })}
          </span>
        </div>
        {order.deliveryLogs && order.deliveryLogs.length > 0 && (
          <div className="mt-4 space-y-2">
            {order.deliveryLogs.map((log: any, index: number) => (
              <div key={index} className="flex items-center gap-3 text-sm text-gray-600 dark:text-gray-400">
                <Truck className="h-4 w-4" />
                <span>{log.status}</span>
                <span className="text-gray-400 dark:text-gray-500">
                  {new Date(log.createdAt).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Order Items */}
      <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10">
        <div className="p-6 border-b border-gray-200 dark:border-white/10">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Order Items</h2>
        </div>
        <div className="divide-y divide-gray-200 dark:divide-white/10">
          {order.items.map((item: any) => {
            const hoverClasses = getUnifiedListItemHover();
            const productUrl = `/products/${item.product.id}`;
            return (
              <div key={item.id} className={hoverClasses.container}>
                <div className="flex items-center gap-4">
                  {item.product.images[0] && (
                    <Link href={productUrl} className={`flex-shrink-0 ${hoverClasses.imageContainer}`}>
                      <img
                        src={item.product.images[0].url}
                        alt={item.product.name}
                        className={`h-20 w-20 md:h-24 md:w-24 rounded-lg ${hoverClasses.image}`}
                      />
                    </Link>
                  )}
                  <div className="flex-1 min-w-0">
                    <Link href={productUrl}>
                      <h3 className={`text-base md:text-lg font-semibold ${hoverClasses.textHover}`}>
                        {item.product.name}
                      </h3>
                    </Link>
                  <div className="flex flex-wrap items-center gap-2 md:gap-4 mt-1">
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {item.variant?.name || 'N/A'}
                    </p>
                    <span className="text-gray-400 dark:text-gray-500">•</span>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Quantity: <span className="font-medium">{item.quantity}</span>
                    </p>
                  </div>
                </div>
                  <div className="flex-shrink-0 text-right">
                    <p className={`text-base md:text-lg font-semibold ${hoverClasses.textHover}`}>
                      ₹{parseFloat(item.total.toString()).toLocaleString('en-IN')}
                    </p>
                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                      ₹{parseFloat((parseFloat(item.total.toString()) / item.quantity).toFixed(2)).toLocaleString('en-IN')} each
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Order Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Shipping Address */}
        <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Shipping Address</h2>
          </div>
          {order.shippingAddress ? (
            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-1">
              <p className="font-medium text-gray-900 dark:text-white">{order.shippingAddress.name}</p>
              <p>{order.shippingAddress.addressLine1}</p>
              {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
              <p>
                {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}
              </p>
              <p>{order.shippingAddress.country}</p>
              <p className="mt-2">Phone: {order.shippingAddress.phone}</p>
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No shipping address available</p>
          )}
        </div>

        {/* Payment Information */}
        <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="h-5 w-5 text-gray-600 dark:text-gray-400" />
            <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Payment Information</h2>
          </div>
          {order.payments[0] ? (
            <div className="text-sm text-gray-600 dark:text-gray-400 space-y-2">
              <div className="flex justify-between">
                <span>Payment Method:</span>
                <span className="font-medium text-gray-900 dark:text-white">{order.payments[0].method}</span>
              </div>
              <div className="flex justify-between">
                <span>Payment Status:</span>
                <span className={`font-medium ${
                  order.payments[0].status === 'PAID' ? 'text-green-600 dark:text-green-400' : 'text-yellow-600 dark:text-yellow-400'
                }`}>
                  {order.payments[0].status}
                </span>
              </div>
              {order.payments[0].transactionId && (
                <div className="flex justify-between">
                  <span>Transaction ID:</span>
                  <span className="font-mono text-xs text-gray-900 dark:text-gray-300">{order.payments[0].transactionId}</span>
                </div>
              )}
            </div>
          ) : (
            <p className="text-sm text-gray-500 dark:text-gray-400">No payment information available</p>
          )}
        </div>
      </div>

      {/* Order Summary */}
      <div className="bg-white dark:bg-white/5 rounded-lg border border-gray-200 dark:border-white/10 p-6">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Order Summary</h2>
        <div className="space-y-3">
          <div className="flex justify-between text-sm">
            <span className="text-gray-600 dark:text-gray-400">Subtotal</span>
            <span className="font-medium text-gray-900 dark:text-white">₹{parseFloat(order.subtotal.toString()).toLocaleString('en-IN')}</span>
          </div>
          {parseFloat(order.tax.toString()) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Tax</span>
              <span className="font-medium text-gray-900 dark:text-white">₹{parseFloat(order.tax.toString()).toLocaleString('en-IN')}</span>
            </div>
          )}
          {parseFloat(order.shipping.toString()) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Shipping</span>
              <span className="font-medium text-gray-900 dark:text-white">₹{parseFloat(order.shipping.toString()).toLocaleString('en-IN')}</span>
            </div>
          )}
          {parseFloat(order.discount.toString()) > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-gray-400">Discount</span>
              <span className="font-medium text-green-600 dark:text-green-400">-₹{parseFloat(order.discount.toString()).toLocaleString('en-IN')}</span>
            </div>
          )}
          <div className="border-t border-gray-200 dark:border-white/10 pt-3 flex justify-between">
            <span className="text-lg font-semibold text-gray-900 dark:text-white">Total</span>
            <span className="text-lg font-bold text-gray-900 dark:text-white">₹{parseFloat(order.total.toString()).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}


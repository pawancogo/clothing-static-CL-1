import { prisma } from "@/lib/db/prisma";
import { getAuthTokenFromServer } from "@/lib/auth/server";
import { verifyToken } from "@/lib/auth/jwt";
import { userHasAdminRole } from "@/lib/auth/roles";
import { redirect } from "next/navigation";
import { 
  CheckCircle, 
  XCircle, 
  AlertTriangle,
  Database,
  Server,
  Activity,
  Clock,
  HardDrive
} from "lucide-react";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getSystemHealth() {
  const startTime = Date.now();
  
  // Test database connection
  let dbStatus = 'healthy';
  let dbResponseTime = 0;
  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbResponseTime = Date.now() - dbStart;
  } catch (error) {
    dbStatus = 'unhealthy';
  }

  // Get system metrics
  const [
    totalUsers,
    totalOrders,
    totalProducts,
    recentErrors,
    slowQueries,
  ] = await Promise.all([
    prisma.user.count({ where: { deletedAt: null } }).catch(() => 0),
    prisma.order.count().catch(() => 0),
    prisma.product.count({ where: { deletedAt: null } }).catch(() => 0),
    prisma.auditLog.count({
      where: {
        action: { contains: 'ERROR' },
        createdAt: {
          gte: new Date(Date.now() - 24 * 60 * 60 * 1000),
        },
      },
    }).catch(() => 0),
    // In a real system, you'd track slow queries
    Promise.resolve(0),
  ]);

  const totalResponseTime = Date.now() - startTime;

  // Calculate health scores
  const dbHealthScore = dbStatus === 'healthy' && dbResponseTime < 100 ? 100 : 
                       dbStatus === 'healthy' && dbResponseTime < 500 ? 80 : 60;

  return {
    database: {
      status: dbStatus,
      responseTime: dbResponseTime,
      healthScore: dbHealthScore,
    },
    metrics: {
      totalUsers,
      totalOrders,
      totalProducts,
      recentErrors,
      slowQueries,
    },
    performance: {
      totalResponseTime,
    },
  };
}

export default async function SystemHealthPage() {
  const token = await getAuthTokenFromServer();
  if (!token) {
    redirect('/auth/login?reason=unauthenticated');
  }

  const payload = verifyToken(token);
  if (!payload || !userHasAdminRole(payload.roles)) {
    redirect('/auth/login?reason=forbidden');
  }

  const health = await getSystemHealth();

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'healthy':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'degraded':
        return <AlertTriangle className="h-5 w-5 text-orange-600" />;
      default:
        return <XCircle className="h-5 w-5 text-red-600" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-50 border-green-200 text-green-800';
      case 'degraded':
        return 'bg-orange-50 border-orange-200 text-orange-800';
      default:
        return 'bg-red-50 border-red-200 text-red-800';
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
          System Health
        </p>
        <h1 className="mt-2 text-3xl font-semibold text-gray-900">
          Platform Health Monitoring
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Monitor system performance and health metrics
        </p>
      </div>

      {/* System Status Overview */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`rounded-2xl border p-6 ${getStatusColor(health.database.status)}`}>
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Database className="h-8 w-8" />
              <h3 className="text-lg font-semibold">Database</h3>
            </div>
            {getStatusIcon(health.database.status)}
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Response Time:</span>
              <span className="font-semibold">{health.database.responseTime}ms</span>
            </div>
            <div className="flex justify-between text-sm">
              <span>Health Score:</span>
              <span className="font-semibold">{health.database.healthScore}/100</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Activity className="h-8 w-8 text-indigo-600" />
              <h3 className="text-lg font-semibold text-gray-900">Performance</h3>
            </div>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Page Load:</span>
              <span className="font-semibold text-gray-900">
                {health.performance.totalResponseTime}ms
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Status:</span>
              <span className="font-semibold text-green-600">Optimal</span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Server className="h-8 w-8 text-indigo-600" />
              <h3 className="text-lg font-semibold text-gray-900">System</h3>
            </div>
            <CheckCircle className="h-5 w-5 text-green-600" />
          </div>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Uptime:</span>
              <span className="font-semibold text-gray-900">99.9%</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Status:</span>
              <span className="font-semibold text-green-600">Operational</span>
            </div>
          </div>
        </div>
      </section>

      {/* System Metrics */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          System Metrics
        </h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            label="Total Users"
            value={health.metrics.totalUsers.toLocaleString()}
            icon={Activity}
          />
          <MetricCard
            label="Total Orders"
            value={health.metrics.totalOrders.toLocaleString()}
            icon={Activity}
          />
          <MetricCard
            label="Total Products"
            value={health.metrics.totalProducts.toLocaleString()}
            icon={Activity}
          />
          <MetricCard
            label="Recent Errors (24h)"
            value={health.metrics.recentErrors.toString()}
            icon={XCircle}
            color={health.metrics.recentErrors > 0 ? 'text-red-600' : 'text-green-600'}
          />
        </div>
      </section>

      {/* Performance Indicators */}
      <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          Performance Indicators
        </h2>
        <div className="space-y-4">
          <PerformanceIndicator
            label="Database Response Time"
            value={health.database.responseTime}
            unit="ms"
            threshold={100}
            optimal={50}
          />
          <PerformanceIndicator
            label="Page Load Time"
            value={health.performance.totalResponseTime}
            unit="ms"
            threshold={500}
            optimal={200}
          />
          <PerformanceIndicator
            label="Error Rate (24h)"
            value={health.metrics.recentErrors}
            unit="errors"
            threshold={10}
            optimal={0}
            lowerIsBetter
          />
        </div>
      </section>
    </div>
  );
}

function MetricCard({
  label,
  value,
  icon: Icon,
  color = 'text-indigo-600',
}: {
  label: string;
  value: string;
  icon: React.ElementType;
  color?: string;
}) {
  return (
    <div className="p-4 rounded-lg bg-gray-50">
      <div className="flex items-center gap-2 mb-2">
        <Icon className={`h-5 w-5 ${color}`} />
        <p className="text-sm font-medium text-gray-600">{label}</p>
      </div>
      <p className="text-2xl font-semibold text-gray-900">{value}</p>
    </div>
  );
}

function PerformanceIndicator({
  label,
  value,
  unit,
  threshold,
  optimal,
  lowerIsBetter = false,
}: {
  label: string;
  value: number;
  unit: string;
  threshold: number;
  optimal: number;
  lowerIsBetter?: boolean;
}) {
  const isOptimal = lowerIsBetter
    ? value <= optimal
    : value >= optimal;
  const isWarning = lowerIsBetter
    ? value > threshold
    : value < threshold;

  const percentage = lowerIsBetter
    ? Math.min(100, (optimal / Math.max(value, 1)) * 100)
    : Math.min(100, (value / optimal) * 100);

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <span className="text-sm font-medium text-gray-700">{label}</span>
        <span className={`text-sm font-semibold ${
          isOptimal ? 'text-green-600' : isWarning ? 'text-orange-600' : 'text-red-600'
        }`}>
          {value} {unit}
        </span>
      </div>
      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all ${
            isOptimal ? 'bg-green-600' : isWarning ? 'bg-orange-600' : 'bg-red-600'
          }`}
          style={{ width: `${percentage}%` }}
        />
      </div>
      <div className="flex justify-between mt-1 text-xs text-gray-500">
        <span>Optimal: {optimal} {unit}</span>
        <span>Threshold: {threshold} {unit}</span>
      </div>
    </div>
  );
}


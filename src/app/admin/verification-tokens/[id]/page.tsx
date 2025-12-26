import { prisma } from "@/lib/db/prisma";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Key, User, Calendar, CheckCircle, XCircle, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge/index";

export const revalidate = 0;
export const dynamic = 'force-dynamic';

async function getVerificationToken(id: string) {
  const token = await prisma.verificationToken.findUnique({
    where: { id },
    include: {
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
  });

  return token;
}

export default async function AdminVerificationTokenDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const token = await getVerificationToken(id);

  if (!token) {
    notFound();
  }

  const formatDateTime = (date: Date) => {
    return new Intl.DateTimeFormat("en", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  };

  const isExpired = new Date(token.expiresAt) < new Date();
  const isUsed = token.usedAt !== null;

  const getTypeBadge = (type: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      EMAIL_VERIFICATION: { className: "bg-blue-100 text-blue-800", label: "Email Verification" },
      PASSWORD_RESET: { className: "bg-orange-100 text-orange-800", label: "Password Reset" },
      SUPPLIER_INVITATION: { className: "bg-purple-100 text-purple-800", label: "Supplier Invitation" },
      ADMIN_INVITATION: { className: "bg-indigo-100 text-indigo-800", label: "Admin Invitation" },
    };

    const variant = variants[type] || { className: "bg-gray-100 text-gray-800", label: type };
    return (
      <Badge className={variant.className}>
        {variant.label}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/verification-tokens">
            <Button variant="outline" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back
            </Button>
          </Link>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.24em] text-indigo-500">
              Verification Token Details
            </p>
            <h1 className="mt-2 text-3xl font-semibold text-gray-900">Token Details</h1>
            <p className="mt-1 text-sm text-gray-600">ID: {token.id}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {getTypeBadge(token.type)}
          {isUsed ? (
            <Badge className="bg-green-100 text-green-800">
              <CheckCircle className="mr-1 h-3 w-3" />
              Used
            </Badge>
          ) : (
            <Badge className="bg-gray-100 text-gray-800">
              <XCircle className="mr-1 h-3 w-3" />
              Unused
            </Badge>
          )}
          {isExpired && !isUsed && (
            <Badge className="bg-red-100 text-red-800">
              Expired
            </Badge>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Token Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Token Information</h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Type</dt>
                <dd>{getTypeBadge(token.type)}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Token</dt>
                <dd className="text-sm text-gray-900 font-mono break-all max-w-md text-right">
                  {token.token}
                </dd>
              </div>
              {token.code && (
                <div className="flex items-start justify-between">
                  <dt className="text-sm font-medium text-gray-500">Code</dt>
                  <dd className="text-sm text-gray-900 font-mono">{token.code}</dd>
                </div>
              )}
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Status</dt>
                <dd>
                  {isUsed ? (
                    <Badge className="bg-green-100 text-green-800">
                      <CheckCircle className="mr-1 h-3 w-3" />
                      Used
                    </Badge>
                  ) : isExpired ? (
                    <Badge className="bg-red-100 text-red-800">
                      <XCircle className="mr-1 h-3 w-3" />
                      Expired
                    </Badge>
                  ) : (
                    <Badge className="bg-yellow-100 text-yellow-800">
                      <Key className="mr-1 h-3 w-3" />
                      Active
                    </Badge>
                  )}
                </dd>
              </div>
            </dl>
          </div>

          {/* User Information */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <User className="h-4 w-4" />
              User Information
            </h2>
            <dl className="space-y-3">
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Name</dt>
                <dd className="text-sm text-gray-900">
                  {token.user.name || "N/A"}
                </dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">Email</dt>
                <dd className="text-sm text-gray-900">{token.user.email}</dd>
              </div>
              <div className="flex items-start justify-between">
                <dt className="text-sm font-medium text-gray-500">User ID</dt>
                <dd className="text-sm text-gray-900 font-mono">{token.user.id}</dd>
              </div>
              <div className="mt-4">
                <Link
                  href={`/admin/users/${token.user.id}`}
                  className="inline-flex items-center gap-2 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                >
                  View User Profile →
                </Link>
              </div>
            </dl>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Timestamps */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              Timestamps
            </h2>
            <dl className="space-y-2 text-sm">
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Created</dt>
                <dd className="text-gray-900">{formatDateTime(token.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between">
                <dt className="text-gray-500">Expires</dt>
                <dd className={`text-gray-900 ${isExpired ? 'text-red-600' : ''}`}>
                  {formatDateTime(token.expiresAt)}
                </dd>
              </div>
              {token.usedAt && (
                <div className="flex items-center justify-between">
                  <dt className="text-gray-500">Used At</dt>
                  <dd className="text-gray-900">{formatDateTime(token.usedAt)}</dd>
                </div>
              )}
            </dl>
          </div>

          {/* Status Summary */}
          <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Status Summary</h2>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Valid</span>
                {!isExpired && !isUsed ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-red-600" />
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Used</span>
                {isUsed ? (
                  <CheckCircle className="h-5 w-5 text-green-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-gray-400" />
                )}
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">Expired</span>
                {isExpired ? (
                  <CheckCircle className="h-5 w-5 text-red-600" />
                ) : (
                  <XCircle className="h-5 w-5 text-gray-400" />
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


import { NextRequest, NextResponse } from 'next/server';
import { NavigationAudience, NavigationItem } from '@prisma/client';
import { prisma } from '@/lib/db/prisma';
import { getTokenFromRequest, verifyToken } from '@/lib/auth/jwt';

export const dynamic = 'force-dynamic';

type NavigationNode = NavigationItem & { children: NavigationNode[] };

const allowedAudiences = (authenticated: boolean) =>
  authenticated
    ? [NavigationAudience.ALL, NavigationAudience.AUTHENTICATED]
    : [NavigationAudience.ALL, NavigationAudience.GUEST];

const buildTree = (items: NavigationItem[]): NavigationNode[] => {
  const map = new Map<string, NavigationNode>();
  const roots: NavigationNode[] = [];

  items.forEach((item) => {
    map.set(item.id, { ...item, children: [] });
  });

  map.forEach((node) => {
    if (node.parentId && map.has(node.parentId)) {
      map.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  });

  const sortRecursive = (nodes: NavigationNode[]) => {
    nodes.sort((a, b) => a.order - b.order || a.label.localeCompare(b.label));
    nodes.forEach((child) => sortRecursive(child.children));
  };

  sortRecursive(roots);
  return roots;
};

export async function GET(request: NextRequest) {
  try {
    const token = getTokenFromRequest(request);
    const payload = token ? verifyToken(token) : null;

    const records = await prisma.navigationItem.findMany({
      where: {
        isActive: true,
        audience: { in: allowedAudiences(Boolean(payload)) },
      },
      orderBy: [
        { parentId: 'asc' },
        { order: 'asc' },
        { label: 'asc' },
      ],
    });

    return NextResponse.json(
      { data: buildTree(records) },
      { headers: { 'Cache-Control': 'public, s-maxage=60' } },
    );
  } catch (error: any) {
    console.error('Navigation API error:', error);
    return NextResponse.json(
      { error: 'Failed to load navigation menu' },
      { status: 500 },
    );
  }
}


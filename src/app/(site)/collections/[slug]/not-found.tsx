import { redirect } from 'next/navigation';

export default function CollectionSlugNotFound() {
  redirect('/products');
}

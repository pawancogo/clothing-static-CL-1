'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { CreditCard, MapPin, Lock, ArrowRight, Edit2, X } from 'lucide-react';
import { toast } from 'sonner';
import Link from 'next/link';
import { CartValidator } from './CartValidator';
import { AddressForm } from './AddressForm';
import { RazorpayCheckout } from '@/components/payment/RazorpayCheckout';
import { requiresGateway } from '@/lib/payment/utils';

interface CartItem {
  id: string;
  quantity: number;
  product: {
    id: string;
    name: string;
    slug: string;
    images: Array<{ url: string }>;
  };
  variant: {
    id: string;
    name: string;
    price: any;
  };
}

interface Address {
  id: string;
  name: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  landmark: string | null;
  city: string;
  state: string;
  country: string;
  pincode: string;
  isDefault: boolean;
}

interface CheckoutFormProps {
  cartItems: CartItem[];
  addresses: Address[];
  totals: {
    subtotal: number;
    shipping: number;
    tax: number;
    total: number;
  };
}

export function CheckoutForm({ cartItems, addresses, totals }: CheckoutFormProps) {
  const router = useRouter();
  const [selectedAddressId, setSelectedAddressId] = useState(
    addresses.find(a => a.isDefault)?.id || addresses[0]?.id || ''
  );
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCartValid, setIsCartValid] = useState(true);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addressesList, setAddressesList] = useState(addresses);
  const [razorpayOptions, setRazorpayOptions] = useState<any>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [orderId, setOrderId] = useState<string | null>(null);
  const [isOrderGroup, setIsOrderGroup] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedAddressId) {
      toast.error('Please select a shipping address');
      return;
    }

    if (!isCartValid) {
      toast.error('Please fix cart issues before proceeding');
      return;
    }

    // Final validation before order submission
    try {
      const validationResponse = await fetch('/api/customer/cart/validate', {
        method: 'POST',
        credentials: 'include',
      });

      if (validationResponse.ok) {
        const validation = await validationResponse.json();
        if (!validation.valid) {
          toast.error('Cart validation failed. Please review your cart.');
          // Don't refresh here - let CartValidator handle the UI update
          return;
        }
      }
    } catch (error) {
      console.error('Validation error:', error);
      // Continue with order if validation fails (non-blocking)
    }

    setIsSubmitting(true);

    try {
      const response = await fetch('/api/customer/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          shippingAddressId: selectedAddressId,
          paymentMethod,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        
        // Clear cart on client side and dispatch event to update cart UI
        if (typeof window !== 'undefined') {
          window.dispatchEvent(new Event('cartUpdated'));
        }
        
        // Handle payment flow
        const isCOD = paymentMethod === 'CASH_ON_DELIVERY';
        const needsPayment = requiresGateway(paymentMethod as any);
        
        if (isCOD || !needsPayment) {
          // Cash on Delivery - no payment gateway needed
          if (result.success && result.orderGroup) {
            toast.success(`Order placed successfully! ${result.orderCount} order${result.orderCount > 1 ? 's' : ''} created.`);
            router.push(`/customer/orders?group=${result.orderGroup.groupNumber}&success=true`);
          } else if (result.id) {
            toast.success('Order placed successfully!');
            router.push(`/customer/orders/${result.id}?success=true`);
          } else {
            toast.success('Order placed successfully!');
            router.push('/customer/orders?success=true');
          }
        } else {
          // Online payment - need to create payment order and open Razorpay
          if (result.success && result.orderGroup) {
            // Order group - create combined payment
            setIsOrderGroup(true);
            setOrderId(result.orderGroup.id); // Store group ID
            
            const paymentResponse = await fetch('/api/payments/create-order-group', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                orderGroupId: result.orderGroup.id,
                paymentMethod,
              }),
            });
            
            if (paymentResponse.ok) {
              const paymentData = await paymentResponse.json();
              
              if (paymentData.requiresGateway && paymentData.clientOptions) {
                setPaymentId(paymentData.paymentIds?.[0] || null); // Store first payment ID for reference
                setRazorpayOptions(paymentData.clientOptions);
              } else {
                toast.success('Order placed successfully!');
                router.push(`/customer/orders?group=${result.orderGroup.groupNumber}&success=true`);
              }
            } else {
              const errorData = await paymentResponse.json();
              toast.error(errorData.error || 'Failed to initiate payment');
            }
            } else {
            // Single order
            setIsOrderGroup(false);
            const orderId = result.id || (result.orders && result.orders[0]?.id);
            
            if (!orderId) {
              toast.error('Order created but could not initiate payment');
              return;
            }
            
            setOrderId(orderId);
            
            // Create payment order with gateway
            const paymentResponse = await fetch('/api/payments/create-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              credentials: 'include',
              body: JSON.stringify({
                orderId: orderId,
                paymentMethod,
              }),
            });
            
            if (paymentResponse.ok) {
              const paymentData = await paymentResponse.json();
              
              if (paymentData.requiresGateway && paymentData.clientOptions) {
                setPaymentId(paymentData.paymentId);
                setRazorpayOptions(paymentData.clientOptions);
              } else {
                toast.success('Order placed successfully!');
                router.push(`/customer/orders/${orderId}?success=true`);
              }
            } else {
              const errorData = await paymentResponse.json();
              toast.error(errorData.error || 'Failed to initiate payment');
            }
          }
        }
      } else {
        const data = await response.json();
        toast.error(data.error || 'Failed to place order');
      }
    } catch (error) {
      toast.error('An error occurred');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddressSave = async (updatedAddress: Address) => {
    // Refresh addresses from server to get latest data
    try {
      const response = await fetch('/api/customer/addresses', {
        credentials: 'include',
      });
      if (response.ok) {
        const data = await response.json();
        setAddressesList(data.addresses || []);
        // If the updated address was selected, keep it selected
        if (selectedAddressId === updatedAddress.id) {
          setSelectedAddressId(updatedAddress.id);
        }
      } else {
        // Fallback to local update if API fails
        setAddressesList(addressesList.map(addr => 
          addr.id === updatedAddress.id ? updatedAddress : addr
        ));
      }
    } catch (error) {
      // Fallback to local update on error
      setAddressesList(addressesList.map(addr => 
        addr.id === updatedAddress.id ? updatedAddress : addr
      ));
    }
    setEditingAddressId(null);
  };

  const handleAddressCancel = () => {
    setEditingAddressId(null);
  };

  const handleRazorpaySuccess = async (response: any) => {
    try {
      if (!orderId) {
        toast.error('Payment verification failed - missing order details');
        return;
      }

      // Verify payment with server
      const verifyEndpoint = isOrderGroup 
        ? '/api/payments/verify-group'
        : '/api/payments/verify';
      
      const verifyBody = isOrderGroup
        ? {
            orderGroupId: orderId,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          }
        : {
            paymentId,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_signature: response.razorpay_signature,
          };

      const verifyResponse = await fetch(verifyEndpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(verifyBody),
      });

      if (verifyResponse.ok) {
        const verifyData = await verifyResponse.json();
        
        if (verifyData.success) {
          toast.success('Payment successful! Order confirmed.');
          
          if (isOrderGroup && verifyData.orderGroup) {
            router.push(`/customer/orders?group=${verifyData.orderGroup.groupNumber}&success=true`);
          } else {
            router.push(`/payment/success?orderId=${orderId}&paymentId=${paymentId || ''}`);
          }
        } else {
          toast.error(verifyData.error || 'Payment verification failed');
          if (isOrderGroup) {
            router.push(`/customer/orders?group=${orderId}&error=payment_failed`);
          } else {
            router.push(`/payment/failure?orderId=${orderId}&paymentId=${paymentId || ''}`);
          }
        }
      } else {
        const errorData = await verifyResponse.json();
        toast.error(errorData.error || 'Payment verification failed');
        if (isOrderGroup) {
          router.push(`/customer/orders?group=${orderId}&error=payment_failed`);
        } else {
          router.push(`/payment/failure?orderId=${orderId}&paymentId=${paymentId || ''}`);
        }
      }
    } catch (error) {
      console.error('Payment verification error:', error);
      toast.error('An error occurred during payment verification');
      router.push(`/payment/failure?orderId=${orderId}&paymentId=${paymentId}`);
    } finally {
      setRazorpayOptions(null);
      setPaymentId(null);
      setOrderId(null);
    }
  };

  const handleRazorpayError = (error: any) => {
    console.error('Razorpay error:', error);
    toast.error(error.description || 'Payment failed');
    if (orderId) {
      router.push(`/payment/failure?orderId=${orderId}&paymentId=${paymentId || ''}`);
    }
    setRazorpayOptions(null);
    setPaymentId(null);
    setOrderId(null);
  };

  const handleRazorpayClose = () => {
    toast.info('Payment cancelled');
    setRazorpayOptions(null);
    setPaymentId(null);
    setOrderId(null);
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Cart Validation */}
      <div className="lg:col-span-2">
        <CartValidator 
          onValidationComplete={setIsCartValid}
          autoFix={false}
        />
      </div>

      {/* Main Content */}
      <div className="lg:col-span-2 space-y-6">
        {/* Shipping Address */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Shipping Address</h2>
          </div>
          {addresses.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-sm text-gray-600 mb-4">No addresses saved</p>
              <Link
                href="/customer/addresses"
                className="inline-flex items-center px-4 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                Add Address
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {addressesList.map((address) => {
                if (editingAddressId === address.id) {
                  return (
                    <div key={address.id} className="p-4 border border-indigo-500 rounded-lg bg-indigo-50">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="font-medium text-gray-900">Edit Address</h3>
                        <button
                          onClick={() => setEditingAddressId(null)}
                          className="p-1 hover:bg-indigo-100 rounded transition-colors"
                          aria-label="Cancel editing"
                        >
                          <X className="h-4 w-4 text-gray-600" />
                        </button>
                      </div>
                      <AddressForm
                        address={address}
                        onSave={handleAddressSave}
                        onCancel={handleAddressCancel}
                        renderAsForm={false}
                      />
                    </div>
                  );
                }

                return (
                  <label
                    key={address.id}
                    className={`block p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedAddressId === address.id
                        ? 'border-indigo-500 bg-indigo-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <input
                      type="radio"
                      name="address"
                      value={address.id}
                      checked={selectedAddressId === address.id}
                      onChange={(e) => setSelectedAddressId(e.target.value)}
                      className="sr-only"
                    />
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <p className="font-medium text-gray-900">{address.name}</p>
                          {address.isDefault && (
                            <span className="text-xs px-2 py-0.5 bg-indigo-100 text-indigo-800 rounded">
                              Default
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          {address.addressLine1}
                          {address.addressLine2 && `, ${address.addressLine2}`}
                        </p>
                        <p className="text-sm text-gray-600">
                          {address.city}, {address.state} {address.pincode}
                        </p>
                        <p className="text-sm text-gray-600">Phone: {address.phone}</p>
                      </div>
                      <div className="flex items-center gap-2 ml-4">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setEditingAddressId(address.id);
                          }}
                          className="p-2 text-gray-600 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          aria-label="Edit address"
                        >
                          <Edit2 className="h-4 w-4" />
                        </button>
                        {selectedAddressId === address.id && (
                          <div className="h-5 w-5 rounded-full bg-purple-600 flex items-center justify-center">
                            <div className="h-2 w-2 rounded-full bg-white" />
                          </div>
                        )}
                      </div>
                    </div>
                  </label>
                );
              })}
              <Link
                href="/customer/addresses"
                className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-500"
              >
                + Add New Address
              </Link>
            </div>
          )}
        </div>

        {/* Payment Method */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="h-5 w-5 text-gray-600" />
            <h2 className="text-lg font-semibold text-gray-900">Payment Method</h2>
          </div>
          <div className="space-y-3">
            {['UPI', 'CREDIT_CARD', 'DEBIT_CARD', 'NETBANKING', 'CASH_ON_DELIVERY'].map((method) => (
              <label
                key={method}
                className={`block p-4 border rounded-lg cursor-pointer transition-colors ${
                  paymentMethod === method
                    ? 'border-indigo-500 bg-indigo-50'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="payment"
                  value={method}
                  checked={paymentMethod === method}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="sr-only"
                />
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">
                    {method.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}
                  </span>
                  {paymentMethod === method && (
                    <div className="h-5 w-5 rounded-full bg-purple-600 flex items-center justify-center">
                      <div className="h-2 w-2 rounded-full bg-white" />
                    </div>
                  )}
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Order Items Summary */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Items</h2>
          <div className="space-y-4">
            {cartItems.map((item) => (
              <div key={item.id} className="flex items-center gap-4">
                {item.product.images[0] && (
                  <img
                    src={item.product.images[0].url}
                    alt={item.product.name}
                    className="h-16 w-16 rounded-lg object-cover"
                  />
                )}
                <div className="flex-1">
                  <p className="font-medium text-gray-900">{item.product.name}</p>
                  <p className="text-sm text-gray-600">{item.variant?.name || 'N/A'}</p>
                  <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                </div>
                <p className="font-semibold text-gray-900">
                  ₹{(parseFloat(item.variant.price.toString()) * item.quantity).toLocaleString('en-IN')}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Order Summary Sidebar */}
      <div className="lg:col-span-1">
        <div className="bg-white rounded-lg border border-gray-200 p-6 sticky top-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
          <div className="space-y-3 mb-6">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span className="font-medium">₹{totals.subtotal.toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Shipping</span>
              <span className="font-medium">
                {totals.shipping === 0 ? 'Free' : `₹${totals.shipping.toLocaleString('en-IN')}`}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Tax (GST)</span>
              <span className="font-medium">₹{totals.tax.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            </div>
            <div className="border-t border-gray-200 pt-3 flex justify-between">
              <span className="text-lg font-semibold text-gray-900">Total</span>
              <span className="text-lg font-bold text-gray-900">
                ₹{totals.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !selectedAddressId || cartItems.length === 0}
            className="w-full inline-flex items-center justify-center px-4 py-3 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Lock className="h-4 w-4 mr-2" />
            {isSubmitting ? 'Placing Order...' : 'Place Order'}
            <ArrowRight className="h-4 w-4 ml-2" />
          </button>

          <p className="mt-4 text-xs text-center text-gray-500 flex items-center justify-center gap-1">
            <Lock className="h-3 w-3" />
            Secure payment processing
          </p>
        </div>
      </div>

      {/* Razorpay Checkout */}
      {razorpayOptions && (
        <RazorpayCheckout
          clientOptions={razorpayOptions}
          onSuccess={handleRazorpaySuccess}
          onError={handleRazorpayError}
          onClose={handleRazorpayClose}
        />
      )}
    </form>
  );
}


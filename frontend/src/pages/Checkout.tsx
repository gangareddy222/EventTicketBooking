import { useState } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import { payForBooking } from '../api/booking';

export default function Checkout() {
  const { bookingId } = useParams<{ bookingId: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { seats, totalAmount } = (location.state as { seats: string[]; totalAmount: number }) || { seats: [], totalAmount: 0 };

  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvv, setCvv] = useState('123');
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setProcessing(true);

    try {
      await payForBooking(bookingId!);
      navigate('/bookings', { state: { newBookingId: bookingId } });
    } catch (err: any) {
      setError(err.response?.data?.message || 'Payment failed to initiate.');
      setProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-bg-deep">
      <nav className="bg-surface border-b border-surface-light px-8 py-4">
        <Link to="/events" className="text-coral hover:underline text-sm">← Back to Events</Link>
      </nav>

      <div className="max-w-md mx-auto p-8">
        <h1 className="font-display text-3xl text-cream mb-6 tracking-wide">Checkout</h1>

        <div className="ticket-stub p-5 mb-6">
          <h2 className="font-display text-lg text-teal tracking-wide mb-2">Order Summary</h2>
          <p className="text-sm text-muted font-mono">Seats: {seats.join(', ')}</p>
          <div className="ticket-perforation mt-3 pt-3">
            <p className="font-display text-2xl text-cream tracking-wide">Total: ₹{totalAmount}</p>
          </div>
        </div>

        <form onSubmit={handlePay} className="bg-surface rounded-lg p-5 space-y-4">
          <h2 className="font-display text-lg text-cream tracking-wide">Payment Details</h2>
          <p className="text-xs text-muted -mt-2">This is a mock payment form — no real card is charged.</p>

          <div>
            <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1">Card Number</label>
            <input
              type="text"
              value={cardNumber}
              onChange={(e) => setCardNumber(e.target.value)}
              className="w-full px-3 py-2.5 bg-surface-light border border-surface-light rounded-md text-cream font-mono focus:outline-none focus:ring-2 focus:ring-coral"
              required
            />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1">Expiry</label>
              <input
                type="text"
                value={expiry}
                onChange={(e) => setExpiry(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface-light border border-surface-light rounded-md text-cream font-mono focus:outline-none focus:ring-2 focus:ring-coral"
                required
              />
            </div>
            <div className="flex-1">
              <label className="block text-xs font-semibold text-muted uppercase tracking-wide mb-1">CVV</label>
              <input
                type="text"
                value={cvv}
                onChange={(e) => setCvv(e.target.value)}
                className="w-full px-3 py-2.5 bg-surface-light border border-surface-light rounded-md text-cream font-mono focus:outline-none focus:ring-2 focus:ring-coral"
                required
              />
            </div>
          </div>

          {error && <div className="bg-coral/10 border border-coral text-coral p-3 rounded text-sm">{error}</div>}

          <button
            type="submit"
            disabled={processing}
            className="w-full bg-teal text-bg-deep font-bold py-2.5 rounded-md hover:brightness-110 disabled:opacity-50 transition-all tracking-wide"
          >
            {processing ? 'PROCESSING...' : `PAY ₹${totalAmount}`}
          </button>
        </form>
      </div>
    </div>
  );
}
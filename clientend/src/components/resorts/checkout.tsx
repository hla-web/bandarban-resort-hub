"use client";
import { useEffect, useState } from 'react';
import { Banknote, CalendarDays, Check, CreditCard, Landmark, LoaderCircle, ShieldCheck, Smartphone } from 'lucide-react';
import { assetURL, api, post, dateAfter, type User } from '@/lib/api';
import { bookingPrice, money, nightsBetween, type Resort } from '@/lib/resorts';

type Room = { id: string; name: string; price: number; capacity: number; inventory: number; available: number };
const paymentMethods = [
  { id: 'cash_at_resort', name: 'Cash at resort', detail: 'Cash on arrival · demo only', icon: Banknote },
  { id: 'bkash', name: 'bKash', detail: 'Mobile wallet · demo only', icon: Smartphone },
  { id: 'nagad', name: 'Nagad', detail: 'Mobile wallet · demo only', icon: Smartphone },
  { id: 'rocket', name: 'Rocket', detail: 'Mobile wallet · demo only', icon: Smartphone },
  { id: 'card', name: 'Debit / credit card', detail: 'Visa and Mastercard · demo only', icon: CreditCard },
  { id: 'bank_transfer', name: 'Bank transfer', detail: 'Bank channel · demo only', icon: Landmark },
];

export default function Checkout({ resort, user, initialDates, guests, onSuccess, initialRoomId }: { resort: Resort; initialRoomId: string; user: User; initialDates: { checkIn: string; checkOut: string }; guests: number; onSuccess: (id: string) => void }) {
  const [dates, setDates] = useState(initialDates);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomId, setRoomId] = useState('');
  const [count, setCount] = useState(1);
  const [guestCount, setGuestCount] = useState(guests);
  const [paymentMethod, setPaymentMethod] = useState('bkash');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api<{ rooms: Room[] }>(`/resorts/${resort.id}/availability?checkIn=${dates.checkIn}&checkOut=${dates.checkOut}`).then(data => {
      if (active) {
        setRooms(data.rooms);
        setRoomId(current => data.rooms.some(room => room.id === current) ? current : data.rooms.find(room => room.id === initialRoomId)?.id || data.rooms[0]?.id || '');
      }
    }).catch(error => { if (active) { setError(error.message); setRooms([]); } });
    return () => { active = false; };
  }, [resort.id, initialRoomId, dates.checkIn, dates.checkOut]);

  const room = rooms.find(item => item.id === roomId);
  const nights = nightsBetween(dates.checkIn, dates.checkOut);
  const pricing = bookingPrice(room?.price || resort.price, nights, count);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError('');
    if (!room || !nights) { setError('Please choose a room and valid stay dates.'); return; }
    setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    try {
      const result = await post<{ booking: { id: string } }>('/bookings', { ...dates, resortId: resort.id, roomId, guests: guestCount, rooms: count, name: values.name, phone: values.phone, acceptPolicy: values.policy === 'on', paymentMethod });
      onSuccess(result.booking.id);
    } catch (error) { setError((error as Error).message); }
    finally { setBusy(false); }
  }

  return <form onSubmit={submit} className="checkout-layout">
    <div>
      <div className="step-line"><span><i>1</i> Your stay</span><span><i>2</i> Guest details</span><span><i>3</i> Demo payment choice</span></div>
      <h3>A few details, then you are all set.</h3>
      <div className="form-grid">
        <label>Check-in<input type="date" value={dates.checkIn} min={dateAfter(0)} required onChange={event => setDates({ ...dates, checkIn: event.target.value })} /></label>
        <label>Check-out<input type="date" value={dates.checkOut} min={dates.checkIn} required onChange={event => setDates({ ...dates, checkOut: event.target.value })} /></label>
      </div>
      <fieldset className="checkout-room-options">
        <legend>Choose your room</legend>
        {rooms.length === 0 ? <p className="muted">Room options will appear when availability loads.</p> : rooms.map(item => <label key={item.id} className={roomId === item.id ? 'selected' : ''}>
          <input type="radio" name="roomId" value={item.id} checked={roomId === item.id} disabled={item.available === 0} onChange={() => setRoomId(item.id)} required />
          <span><strong>{item.name}</strong><small>{item.capacity} guests · {item.available} available</small></span>
          <b>{money(item.price)}<small> / night</small></b>
        </label>)}
      </fieldset>
      <div className="form-grid">
        <label>Guests<input type="number" min={1} max={40} value={guestCount} onChange={event => setGuestCount(Number(event.target.value))} required /></label>
        <label>Rooms<input type="number" min={1} max={10} value={count} onChange={event => setCount(Number(event.target.value))} required /></label>
      </div>
      <h3>Who is coming along?</h3>
      <label>Full name<input name="name" required minLength={2} defaultValue={user.name} autoComplete="name" /></label>
      <label>Phone number<input name="phone" type="tel" required pattern="\+?[0-9\s()\-]{7,25}" placeholder="+880 1XXXXXXXXX" autoComplete="tel" /></label>
      <fieldset className="payment-methods">
        <legend>Choose a demo payment option</legend>
        <p>No money moves in this preview. This records your preferred payment method only.</p>
        {paymentMethods.map(({ id, name, detail, icon: Icon }) => <label key={id} className={paymentMethod === id ? 'selected' : ''}>
          <input type="radio" name="paymentMethod" value={id} checked={paymentMethod === id} onChange={() => setPaymentMethod(id)} />
          <Icon size={19} /><span><strong>{name}</strong><small>{detail}</small></span>
        </label>)}
      </fieldset>
      <div className="notice"><ShieldCheck size={23} /><div><strong>Demo reservation</strong><p>Booking requests and payment confirmations are simulated. No real payment is collected. Cancel before check-in for an 80% demo refund of the advance.</p></div></div>
      <label className="check-label"><input type="checkbox" name="policy" required />I agree to the demo cancellation policy and understand that no real payment or resort reservation will be made.</label>
    </div>
    <aside className="booking-summary">
      <img src={assetURL(resort.image)} alt={resort.name} />
      <div className="summary-inner">
        <span className="eyebrow">YOUR LITTLE ESCAPE</span><h3>{resort.name}</h3><p>{resort.location}</p>
        <div className="summary-date"><CalendarDays size={18} />{nights} night{nights !== 1 ? 's' : ''} · {guestCount} guests · {count} room{count !== 1 ? 's' : ''}</div>
        <dl>
          <div><dt>{money(room?.price || resort.price)} × {nights} nights × {count} rooms</dt><dd>{money(pricing.subtotal)}</dd></div>
          <div><dt>Service fee (5%)</dt><dd>{money(pricing.serviceFee)}</dd></div>
          <div className="summary-total"><dt>Total</dt><dd>{money(pricing.total)}</dd></div>
          <div><dt>At resort after booking (70%)</dt><dd>{money(pricing.dueAtResort)}</dd></div>
        </dl>
        <div className="advance"><span>Demo advance</span><strong>{money(pricing.advance)}</strong></div>
        <p className="demo-note">Selected: {paymentMethods.find(method => method.id === paymentMethod)?.name}. Demo status only; no money is collected.</p>
        {room && <p className="demo-note">{room.available} rooms available for these dates. Updated by the hotel.</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="button full" disabled={busy || !room || nights < 1 || room.available < count}>{busy ? <LoaderCircle size={18} className="spin" /> : <Check size={18} />}Create demo reservation</button>
      </div>
    </aside>
  </form>;
}

"use client";

import { BookOpen, CalendarDays, Clock3, Compass, ExternalLink, Mail, MapPin, Phone, ShieldCheck } from "lucide-react";
import { siteContact } from "@/lib/site-info";

export function AboutUs() {
  return <div className="about-content">
    <div className="story-image"><img src="/images/bandarban-hills.jpg" alt="Green hills around Bandarban"/></div>
    <p className="dialog-intro">A thoughtful starting point for discovering stays in Bandarban.</p>
    <p>Bandarban Resort Hub brings resort discovery, side-by-side comparisons, and booking requests together in one place. Travelers can explore areas, review hotel-managed room details, compare prices and facilities, then follow their request from their account.</p>
    <div className="info-card-grid">
      <article><Compass size={21}/><h3>Discover</h3><p>Browse stays and nearby places, with location pins marked approximate unless exact coordinates are provided.</p></article>
      <article><BookOpen size={21}/><h3>Compare</h3><p>Review room options, amenities, rates, and booking details before choosing a stay.</p></article>
      <article><CalendarDays size={21}/><h3>Request a stay</h3><p>Send a booking request, then check My Trips for the hotel’s review and status updates.</p></article>
    </div>
    <section className="info-section"><h3>How a booking request works</h3><ol><li>Choose a resort, room, dates, and guest count.</li><li>Review the price breakdown and submit a request.</li><li>The hotel partner reviews availability and accepts or declines.</li><li>Follow the status or cancel the request from My Trips.</li></ol></section>
    <section className="info-section"><h3>About listing details</h3><p>Hotel partners manage their property descriptions, room types, rates, facilities, and availability. Map pins are approximate when a property has no exact coordinates. Confirm location and travel arrangements with the resort before your trip.</p></section>
    <div className="notice"><ShieldCheck size={23}/><p><strong>Development preview:</strong> sample properties, photos, ratings, and reviews are illustrative. Booking payments and refunds are simulated; no real reservation or money transfer takes place.</p></div>
  </div>;
}

export function ContactUs({ onTrips, onResorts }: { onTrips: () => void; onResorts: () => void }) {
  const hasContact = Object.values(siteContact).some(Boolean);
  const whatsapp = siteContact.whatsapp.replace(/[^\d]/g, "");
  return <div className="contact-content">
    <div className="auth-symbol"><Mail size={30}/></div>
    <p className="dialog-intro">Questions about a stay or using the website? Use the contact channels below, or find help for your booking.</p>
    {hasContact ? <div className="contact-channel-grid">
      {siteContact.email&&<a className="contact-channel" href={`mailto:${siteContact.email}`}><Mail size={20}/><span><strong>Email</strong><small>{siteContact.email}</small></span></a>}
      {siteContact.secondaryEmail&&<a className="contact-channel" href={`mailto:${siteContact.secondaryEmail}`}><Mail size={20}/><span><strong>Alternate email</strong><small>{siteContact.secondaryEmail}</small></span></a>}
      {siteContact.phone&&<a className="contact-channel" href={`tel:${siteContact.phone.replace(/[^\d+]/g, "")}`}><Phone size={20}/><span><strong>Call</strong><small>{siteContact.phone}</small></span></a>}
      {siteContact.secondaryPhone&&<a className="contact-channel" href={`tel:${siteContact.secondaryPhone.replace(/[^\d+]/g, "")}`}><Phone size={20}/><span><strong>Alternate phone</strong><small>{siteContact.secondaryPhone}</small></span></a>}
      {whatsapp&&<a className="contact-channel" href={`https://wa.me/${whatsapp}`} target="_blank" rel="noreferrer"><Phone size={20}/><span><strong>WhatsApp</strong><small>{siteContact.whatsapp}</small></span></a>}
      {siteContact.address&&<div className="contact-channel"><MapPin size={20}/><span><strong>Office</strong><small>{siteContact.address}</small></span></div>}
      {siteContact.hours&&<div className="contact-channel"><Clock3 size={20}/><span><strong>Support hours</strong><small>{siteContact.hours}</small></span></div>}
      {siteContact.facebook&&<a className="contact-channel" href={siteContact.facebook} target="_blank" rel="noreferrer"><ExternalLink size={20}/><span><strong>Facebook</strong><small>Visit our page</small></span></a>}
      {siteContact.secondaryFacebook&&<a className="contact-channel" href={siteContact.secondaryFacebook} target="_blank" rel="noreferrer"><ExternalLink size={20}/><span><strong>Facebook profile</strong><small>Visit our profile</small></span></a>}
      {siteContact.instagram&&<a className="contact-channel" href={siteContact.instagram} target="_blank" rel="noreferrer"><ExternalLink size={20}/><span><strong>Instagram</strong><small>Visit our profile</small></span></a>}
    </div> : <div className="contact-pending"><p>Our public support contact details are being prepared. Add your support email, phone, office address, and social links before publishing the site.</p><small>Contact details can be set in the customer app’s .env.local file.</small></div>}
    <section className="info-section contact-help"><h3>What do you need help with?</h3><ul><li><strong>Booking status or cancellation:</strong> open My Trips while signed in. Hotels review booking requests in their partner portal.</li><li><strong>Room details, prices, or facilities:</strong> these are maintained by each hotel partner. Check the resort listing and confirm details with the property before travel.</li><li><strong>Hotel partner access:</strong> hotel accounts are created by the platform administrator.</li></ul></section>
    <div className="dialog-footer"><button className="outline-button" onClick={onResorts}>Browse resorts</button><button className="button" onClick={onTrips}>Open My Trips</button></div>
    <p className="small-note">This local demo does not send email or provide live support. Demo payments are simulated.</p>
  </div>;
}

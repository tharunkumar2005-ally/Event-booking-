import { Calendar, MapPin, Users } from 'lucide-react';
import { Link } from 'react-router-dom';
import { FALLBACK_EVENT_IMAGE, formatDate, formatPrice } from '../utils/format';

export default function EventCard({ event }) {
  const soldOut = Number(event.availableSeats) <= 0;

  return (
    <article className="card">
      <div className="card-image-wrap">
        <img
          src={event.imageurl || FALLBACK_EVENT_IMAGE}
          alt={event.title}
          className="card-image"
          onError={(e) => {
            e.currentTarget.src = FALLBACK_EVENT_IMAGE;
          }}
        />
        <span className="card-category">{event.category}</span>
        <span className="card-price">{formatPrice(event.ticketPrice)}</span>
      </div>

      <div className="card-body">
        <h3 className="card-title">{event.title}</h3>
        <p className="card-desc">{event.description}</p>

        <div className="card-meta">
          <div className="meta-row">
            <Calendar size={15} />
            <span>{formatDate(event.date)}</span>
          </div>
          <div className="meta-row">
            <MapPin size={15} />
            <span>{event.location}</span>
          </div>
          <div className="meta-row">
            <Users size={15} />
            <span>
              {soldOut
                ? 'Sold out'
                : `${event.availableSeats} / ${event.totalSeats} seats left`}
            </span>
          </div>
        </div>

        <Link
          to={`/events/${event._id}`}
          className={`btn ${soldOut ? 'btn-secondary' : 'btn-primary'} btn-block`}
        >
          {soldOut ? 'View Details' : 'Book Tickets'}
        </Link>
      </div>
    </article>
  );
}

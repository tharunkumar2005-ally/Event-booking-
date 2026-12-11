import { Search, Sparkles } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { eventsAPI, getErrorMessage } from '../api/client';
import EventCard from '../components/EventCard';

export default function EventsPage() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [priceRange, setPriceRange] = useState('all');
  const [sortBy, setSortBy] = useState('date');

  const loadEvents = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await eventsAPI.getAll();
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Unable to load events right now.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvents();
  }, []);

  const categoryStats = useMemo(() => {
    const counts = new Map();
    for (const ev of events) {
      if (!ev.category) continue;
      counts.set(ev.category, (counts.get(ev.category) || 0) + 1);
    }
    return [
      { name: 'All', count: events.length },
      ...Array.from(counts.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .map(([name, count]) => ({ name, count })),
    ];
  }, [events]);

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();

    const list = events.filter((event) => {
      const matchesCategory =
        category === 'All' ||
        event.category?.toLowerCase() === category.toLowerCase();

      const matchesSearch =
        !q ||
        event.title?.toLowerCase().includes(q) ||
        event.location?.toLowerCase().includes(q) ||
        event.category?.toLowerCase().includes(q) ||
        event.description?.toLowerCase().includes(q);

      const price = Number(event.ticketPrice || 0);
      let matchesPrice = true;
      if (priceRange === 'free') matchesPrice = price === 0;
      else if (priceRange === 'under-500') matchesPrice = price > 0 && price <= 500;
      else if (priceRange === '500-1000') matchesPrice = price > 500 && price <= 1000;
      else if (priceRange === 'above-1000') matchesPrice = price > 1000;

      return matchesCategory && matchesSearch && matchesPrice;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return Number(a.ticketPrice) - Number(b.ticketPrice);
      if (sortBy === 'price-desc') return Number(b.ticketPrice) - Number(a.ticketPrice);
      return new Date(a.date) - new Date(b.date);
    });
  }, [events, search, category, priceRange, sortBy]);

  return (
    <div>
      <section className="hero">
        <div className="hero-badge">
          <Sparkles size={14} />
          OTP-Verified Instant Event Reservations
        </div>
        <h1>Discover unforgettable live experiences.</h1>
        <p>
          Browse curated concerts, tech summits, hands-on workshops, comedy nights, and
          community events. Filter by category or ticket price and reserve with email OTP.
        </p>

        <div className="filters-bar">
          <div className="input-wrap">
            <Search size={17} className="input-icon" />
            <input
              type="text"
              className="input with-icon"
              placeholder="Search by title, city, category, or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            className="select"
            value={priceRange}
            onChange={(e) => setPriceRange(e.target.value)}
            aria-label="Filter by price range"
          >
            <option value="all">All Prices</option>
            <option value="free">Free Events</option>
            <option value="under-500">₹1 – ₹500</option>
            <option value="500-1000">₹501 – ₹1,000</option>
            <option value="above-1000">Above ₹1,000</option>
          </select>

          <select
            className="select"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort events"
          >
            <option value="date">Sort: Upcoming Date</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => {
              setSearch('');
              setCategory('All');
              setPriceRange('all');
              setSortBy('date');
            }}
          >
            Reset
          </button>
        </div>
      </section>

      {!loading && events.length > 0 && (
        <div className="category-pills" role="tablist" aria-label="Event categories">
          {categoryStats.map((cat) => (
            <button
              key={cat.name}
              type="button"
              role="tab"
              aria-selected={category === cat.name}
              className={`category-pill ${category === cat.name ? 'active' : ''}`}
              onClick={() => setCategory(cat.name)}
            >
              <span>{cat.name}</span>
              <span className="category-count">{cat.count}</span>
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="alert alert-error" style={{ marginBottom: '1.5rem' }}>
          {error}{' '}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            style={{ marginLeft: '0.75rem' }}
            onClick={loadEvents}
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="empty-state">Loading upcoming events...</div>
      ) : filteredEvents.length === 0 ? (
        <div className="empty-state">
          <h3>No matching events found</h3>
          <p>Try clearing your filters or check back later for new listings.</p>
        </div>
      ) : (
        <div className="events-grid">
          {filteredEvents.map((event) => (
            <EventCard key={event._id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}

import { ArrowUpRight, MapPin, CalendarDays } from 'lucide-react';
import { Link } from 'react-router-dom';
import { assets } from '../../config/assets';
import { StatusBadge } from '../common/StatusBadge';

const formatDate = (date) => new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(date));

export function ItemCard({ item, featured = false }) {
  const locationName = typeof item.location === 'object' ? item.location?.name : item.location;
  const image = item.images?.[0]?.url || assets.itemPlaceholder;
  return <Link to={`/items/${item.id}`} className={`item-card ${featured ? 'item-card--featured' : ''}`}>
    <div className="item-card__image"><img src={image} alt={item.title} /><StatusBadge value={item.type} /><span className="item-card__arrow"><ArrowUpRight size={16} /></span></div>
    <div className="item-card__body"><div className="eyebrow-row"><span>{item.category || 'General'}</span><span>{item.itemStatus === 'OPEN' ? 'Active report' : item.itemStatus}</span></div><h3>{item.title}</h3><div className="item-card__meta"><span><MapPin size={14} />{locationName}</span><span><CalendarDays size={14} />{formatDate(item.eventDate || item.createdAt)}</span></div></div>
  </Link>;
}

export function MatchCard({ item, reason }) {
  return <div className="match-card"><div className="match-card__image"><img src={item.images?.[0]?.url || assets.itemPlaceholder} alt="" /><span>Potential Match</span></div><div className="match-card__body"><div><StatusBadge value={item.type} /><span className="muted-label">{item.category}</span></div><h3>{item.title}</h3><p>{reason || 'Same category and a nearby campus location suggest this report may be related.'}</p><Link to={`/items/${item.id}`} className="text-link">View item <ArrowUpRight size={15} /></Link></div></div>;
}


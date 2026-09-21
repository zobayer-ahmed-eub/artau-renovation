import { Link } from 'react-router-dom';
const icons={painting:'◩',renovation:'◇',handyman:'✦'};
export default function ServiceCards({services=[]}){
  return <div className="cards three">
    {services.map(s=><article className="service-card" key={s.id || s.slug}>
      <div className="service-icon">{icons[s.slug] || '◆'}</div>
      <p className="eyebrow">{s.kicker || 'Professional service'}</p>
      <h3>{s.title}</h3><p>{s.short_description}</p>
      <Link to={`/${s.slug}`}>Explore {s.title.toLowerCase()} →</Link>
    </article>)}
  </div>
}

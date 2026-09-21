import { Link } from 'react-router-dom';
const icons={painting:'◩',renovation:'◇',handyman:'✦'};
const legacy=new Set(['painting','renovation','handyman']);
const href=slug=>legacy.has(slug)?`/${slug}`:`/services/${slug}`;

export default function ServiceCards({services=[]}){
  return <div className="cards three">
    {services.map(s=><article className="service-card" key={s.id || s.slug}>
      {s.image&&<img className="service-card-image" src={s.image} alt={s.title}/>} 
      {!s.image&&<div className="service-icon">{icons[s.slug] || '◆'}</div>}
      <p className="eyebrow">{s.kicker || 'Professional service'}</p>
      <h3>{s.title}</h3><p>{s.short_description}</p>
      {Number(s.starting_price)>0&&<p className="service-card-price">{s.price_label||'From'} ${Number(s.starting_price).toFixed(2)}{s.price_unit?` / ${s.price_unit}`:''}</p>}
      <Link to={href(s.slug)}>Explore {s.title.toLowerCase()} →</Link>
    </article>)}
  </div>
}

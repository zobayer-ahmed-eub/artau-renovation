import React,{useEffect,useState} from 'react';
import { Link,useParams } from 'react-router-dom';
import Seo from '../components/Seo';
import { api } from '../api';

const legacy=new Set(['painting','renovation','handyman']);
const canonicalFor=slug=>`https://artaurenovation.com.au${legacy.has(slug)?`/${slug}`:`/services/${slug}`}`;

export default function ServicePage({slug:propSlug}){
  const params=useParams();
  const slug=propSlug||params.slug;
  const [service,setService]=useState(null);
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState('');

  useEffect(()=>{
    let live=true;
    setLoading(true); setError('');
    api.service(slug).then(data=>{if(live)setService(data)}).catch(e=>{if(live){setService(null);setError(e.message||'Service not found')}}).finally(()=>{if(live)setLoading(false)});
    return()=>{live=false};
  },[slug]);

  if(loading)return <section className="section"><div className="container"><p>Loading service…</p></div></section>;
  if(!service)return <section className="not-found"><Seo title="Service not found | ARTAU" description="" canonical={canonicalFor(slug)} noindex/><h1>404</h1><h2>Service unavailable</h2><p>{error||'This service is not currently available.'}</p><Link className="btn primary" to="/">Back to home</Link></section>;

  const title=service.seo_title||`${service.title} | ARTAU Painting & Renovation`;
  const desc=service.seo_description||service.short_description||`${service.title} services from ARTAU Painting & Renovation.`;
  const showBooking=Number(service.booking_enabled)!==0;
  const showQuote=Number(service.quote_enabled)!==0;

  return <>
    <Seo title={title} description={desc} canonical={canonicalFor(slug)}/>
    <section className="page-hero"><div className={`container ${service.image?'service-hero-grid':'narrow'}`}>
      <div>
        <p className="eyebrow">{service.kicker||'ARTAU services'}</p>
        <h1>{service.title}</h1>
        <p className="lead">{service.short_description}</p>
        {Number(service.starting_price)>0&&<p className="service-price">{service.price_label||'From'} <strong>${Number(service.starting_price).toFixed(2)}</strong>{service.price_unit&&<span> / {service.price_unit}</span>}</p>}
        <div className="actions">
          {showBooking&&<Link className="btn primary" to="/products">Book online</Link>}
          {showQuote&&<Link className="btn ghost" to={`/contact?service=${encodeURIComponent(slug)}`}>Request a quote</Link>}
          <Link className="btn ghost" to="/projects">See our work</Link>
        </div>
      </div>
      {service.image&&<img className="service-hero-image" src={service.image} alt={service.title}/>} 
    </div></section>

    <section className="section"><div className="container content-grid"><article><h2>Built around good preparation.</h2><div className="service-body">{String(service.body||'').split('\n').filter(Boolean).map((p,i)=><p key={i}>{p}</p>)}</div><p>Every job starts with understanding the property, the required outcome and the practical details that affect access, preparation and timing.</p></article><aside className="feature-box"><h3>What you can expect</h3><ul><li>Clear scope before work begins</li><li>Careful preparation</li><li>Respect for your property</li><li>Tidy work areas</li><li>Practical communication</li><li>Final walkthrough</li></ul>{Number(service.duration_minutes)>0&&<p><strong>Typical duration:</strong> {service.duration_minutes} minutes</p>}</aside></div></section>

    {showQuote&&<section className="section alt"><div className="container cta"><div><p className="eyebrow">Need a price?</p><h2>Send us the details.</h2><p>Photos and a short description help us understand the job faster.</p></div><Link className="btn primary" to={`/contact?service=${encodeURIComponent(slug)}`}>Request a free quote</Link></div></section>}
  </>;
}

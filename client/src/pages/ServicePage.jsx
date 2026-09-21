import React,{useEffect,useState} from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { api } from '../api';

const fallback={
 painting:{title:'Painting',short_description:'Interior and exterior painting with careful preparation and a clean, professional finish.',body:'From refreshes to full repaints, ARTAU focuses on surface preparation, tidy work areas and durable finishes. We can help with interior walls, ceilings, doors, trims, exterior surfaces and general repainting.'},
 renovation:{title:'Renovation',short_description:'Practical renovation work to improve the way your property looks, feels and functions.',body:'ARTAU supports renovation projects with a practical, detail-focused approach. Scope can include preparation, finishing work, repairs, upgrades and coordination across common property improvement tasks.'},
 handyman:{title:'Handyman',short_description:'Reliable help with repairs, maintenance, installations and the smaller jobs that keep a property in shape.',body:'For the jobs that do not need a full renovation, our handyman service covers everyday property maintenance, repairs, minor installations, patching, touch-ups and general improvement work.'}
};
const seo={
 painting:['Professional Painting Services | ARTAU Painting & Renovation','Professional interior and exterior painting services from ARTAU Painting & Renovation. Careful preparation, tidy workmanship and durable finishes.'],
 renovation:['Home Renovation Services | ARTAU Painting & Renovation','Renovation services for Australian homes and properties. ARTAU delivers practical upgrades, repairs and finishing work with clear communication.'],
 handyman:['Handyman Services | ARTAU Painting & Renovation','Reliable handyman services for repairs, maintenance, installations and property improvement jobs. Request a quote from ARTAU.']
};
export default function ServicePage({slug}){
  const [s,setS]=useState(fallback[slug]);
  useEffect(()=>{api.service(slug).then(setS).catch(()=>setS(fallback[slug]));},[slug]);
  const [title,desc]=seo[slug];
  return <>
    <Seo title={title} description={desc} canonical={`https://artaurenovation.com.au/${slug}`}/>
    <section className="page-hero"><div className="container narrow"><p className="eyebrow">ARTAU services</p><h1>{s.title}</h1><p className="lead">{s.short_description}</p>{Number(s.starting_price)>0&&<p className="service-price">{s.price_label||'From'} <strong>${Number(s.starting_price).toFixed(2)}</strong></p>}<div className="actions">{Number(s.booking_enabled)!==0&&<Link className="btn primary" to="/products">Book online</Link>}<Link className="btn ghost" to={`/contact?service=${slug}`}>Request a quote</Link><Link className="btn ghost" to="/projects">See our work</Link></div></div></section>
    <section className="section"><div className="container content-grid"><article><h2>Built around good preparation.</h2><p>{s.body}</p><p>Every job starts with understanding the property, the required outcome and the practical details that affect access, preparation and timing.</p></article><aside className="feature-box"><h3>What you can expect</h3><ul><li>Clear scope before work begins</li><li>Careful preparation</li><li>Respect for your property</li><li>Tidy work areas</li><li>Practical communication</li><li>Final walkthrough</li></ul></aside></div></section>
    <section className="section alt"><div className="container cta"><div><p className="eyebrow">Need a price?</p><h2>Send us the details.</h2><p>Photos and a short description help us understand the job faster.</p></div><Link className="btn primary" to={`/contact?service=${slug}`}>Request a free quote</Link></div></section>
  </>
}

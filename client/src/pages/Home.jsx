import React,{useEffect,useState} from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import Seo from '../components/Seo';
import ServiceCards from '../components/ServiceCards';
import { api } from '../api';

export default function Home(){
  const {settings}=useOutletContext();
  const [services,setServices]=useState([]); const [projects,setProjects]=useState([]); const [testimonials,setTestimonials]=useState([]); const [products,setProducts]=useState([]);
  useEffect(()=>{api.services().then(setServices).catch(()=>{});api.projects().then(setProjects).catch(()=>{});api.testimonials().then(setTestimonials).catch(()=>{});api.products().then(setProducts).catch(()=>{});},[]);
  return <>
    <Seo title="ARTAU Painting & Renovation | Painting, Renovation & Handyman" description="ARTAU Painting & Renovation provides professional painting, renovation and handyman services for Australian homes and businesses. Request a free quote." canonical="https://artaurenovation.com.au/"/>
    <section className="hero">
      <div className="container hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">Australian painting • renovation • handyman</p>
          <h1>Quality work.<br/>A cleaner finish.<br/>A better space.</h1>
          <p className="lead">Practical painting, renovation and handyman support for homes, rentals and businesses. Clear communication, careful preparation and a finish built to last.</p>
          <div className="actions"><Link className="btn primary" to="/contact">Request a free quote</Link><Link className="btn ghost" to="/projects">View projects</Link></div>
          <div className="trust-row"><span>Residential</span><span>Commercial</span><span>Maintenance</span></div>
        </div>
        <div className="hero-panel">
          <img src="/brand/artau-logo.jpg" alt="ARTAU Painting & Renovation"/>
          <div className="hero-panel-copy"><strong>Painting · Renovation · Handyman</strong><span>{settings.service_area || 'Australia'}</span></div>
        </div>
      </div>
    </section>
    <section className="section"><div className="container"><p className="eyebrow">What we do</p><h2>One team for the jobs that improve your property.</h2><ServiceCards services={services}/></div></section>

    {products.length>0&&<section className="section alt"><div className="container"><div className="section-head"><div><p className="eyebrow">Book online</p><h2>Packages with live pricing.</h2></div><Link to="/products">See all packages →</Link></div><div className="product-grid">{products.filter(x=>Number(x.featured)===1).concat(products.filter(x=>Number(x.featured)!==1)).slice(0,3).map(x=>{const price=Number(x.sale_price)>0?x.sale_price:x.price;return <article className="product-card" key={x.id}>{x.image?<img src={x.image} alt={x.name}/>:<div className="product-placeholder">ARTAU</div>}<div className="product-body"><span className="product-cat">{x.category||'Service'}</span><h2><Link to={`/products/${x.slug}`}>{x.name}</Link></h2><p>{x.short_description}</p><div className="price-line"><strong>{Number(price)>0?`$${Number(price).toFixed(2)}`:'Request quote'}</strong>{Number(price)>0&&<small>/ {x.price_unit}</small>}</div><Link className="btn ghost" to={`/products/${x.slug}`}>View package</Link></div></article>})}</div></div></section>}
    <section className="section alt"><div className="container split"><div><p className="eyebrow">How we work</p><h2>Simple from quote to completion.</h2><p className="lead small">We keep the process clear so you know what is happening, what is included and what comes next.</p></div><div className="steps"><div><b>01</b><span><strong>Tell us about the job</strong><small>Send the details, photos and preferred timing.</small></span></div><div><b>02</b><span><strong>Quote & plan</strong><small>We confirm scope, access, preparation and pricing.</small></span></div><div><b>03</b><span><strong>Complete the work</strong><small>Careful execution, tidy site and final walkthrough.</small></span></div></div></div></section>
    <section className="section"><div className="container"><div className="section-head"><div><p className="eyebrow">Recent work</p><h2>Projects that speak for themselves.</h2></div><Link to="/projects">See all projects →</Link></div><div className="project-grid">{projects.slice(0,3).map(p=><article className="project-card" key={p.id}><div className="project-image">{p.cover_image?<img src={p.cover_image} alt={p.title}/>:<div className="image-placeholder">Project photo</div>}</div><div className="project-meta"><span>{p.category}</span><h3>{p.title}</h3>{p.suburb&&<p>{p.suburb}</p>}</div></article>)}</div></div></section>
    {testimonials.length>0&&<section className="section navy"><div className="container"><p className="eyebrow light">Client feedback</p><h2>Good work is remembered.</h2><div className="cards three">{testimonials.slice(0,3).map(t=><blockquote className="testimonial" key={t.id}><div className="stars">{'★'.repeat(Math.max(1,Math.min(5,t.rating||5)))}</div><p>“{t.quote}”</p><footer>{t.name}{t.suburb?` · ${t.suburb}`:''}</footer></blockquote>)}</div></div></section>}
    <section className="section"><div className="container cta"><div><p className="eyebrow">Ready to get started?</p><h2>Tell us what needs doing.</h2><p>Send a few details and we’ll come back to you about the next step.</p></div><Link className="btn primary" to="/contact">Get a free quote</Link></div></section>
  </>
}

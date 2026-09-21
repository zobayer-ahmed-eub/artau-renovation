import React,{useEffect,useState} from 'react';
import { Link,NavLink,Outlet } from 'react-router-dom';
import { api } from '../api';
import { useCart } from '../CartContext';

export default function Layout(){
  const [open,setOpen]=useState(false); const [settings,setSettings]=useState({}); const cart=useCart();
  useEffect(()=>{api.settings().then(setSettings).catch(()=>{});},[]); const close=()=>setOpen(false);
  return <>
    <header className="site-header"><div className="container nav-wrap">
      <Link to="/" className="brand" onClick={close}><img src={settings.logo_url||'/brand/artau-logo.jpg'} alt="ARTAU Painting & Renovation logo"/></Link>
      <button className="menu-btn" onClick={()=>setOpen(!open)} aria-label="Toggle navigation">☰</button>
      <nav className={open?'nav open':'nav'}>
        <NavLink to="/" onClick={close}>Home</NavLink><NavLink to="/painting" onClick={close}>Painting</NavLink><NavLink to="/renovation" onClick={close}>Renovation</NavLink><NavLink to="/handyman" onClick={close}>Handyman</NavLink>
        <NavLink to="/products" onClick={close}>Book / Shop</NavLink><NavLink to="/projects" onClick={close}>Projects</NavLink><NavLink to="/gallery" onClick={close}>Gallery</NavLink><NavLink to="/about" onClick={close}>About</NavLink><NavLink to="/contact" onClick={close}>Contact</NavLink>
        <Link className="cart-link" to="/cart" onClick={close}>Cart <span>{cart.count}</span></Link><Link className="nav-cta" to="/contact" onClick={close}>Free quote</Link>
      </nav>
    </div></header>
    <main><Outlet context={{settings}}/></main>
    <footer className="footer"><div className="container footer-grid">
      <div><img className="footer-logo" src={settings.logo_url||'/brand/artau-logo.jpg'} alt="ARTAU Painting & Renovation"/><p>{settings.booking_notice||'Painting, renovation and handyman services.'}</p></div>
      <div><h4>Services</h4><Link to="/painting">Painting</Link><Link to="/renovation">Renovation</Link><Link to="/handyman">Handyman</Link><Link to="/products">Book / Shop</Link></div>
      <div><h4>Contact</h4>{settings.phone&&<a href={`tel:${settings.phone}`}>{settings.phone}</a>}{settings.email&&<a href={`mailto:${settings.email}`}>{settings.email}</a>}<span>{settings.service_area||'Australia'}</span></div>
      <div><h4>Quick links</h4><Link to="/projects">Projects</Link><Link to="/gallery">Gallery</Link><Link to="/about">About</Link><Link to="/contact">Request a quote</Link><Link to="/admin/login">Admin</Link></div>
    </div><div className="container footer-bottom">© {new Date().getFullYear()} ARTAU Painting & Renovation. All rights reserved.</div></footer>
  </>;
}

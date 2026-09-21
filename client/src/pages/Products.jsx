import React,{useEffect,useMemo,useState} from 'react';
import { Link } from 'react-router-dom';
import Seo from '../components/Seo';
import { api } from '../api';
import { useCart } from '../CartContext';

const money=(n,s='$')=>`${s}${Number(n||0).toFixed(2)}`;
export default function Products(){
  const [items,setItems]=useState([]);const [settings,setSettings]=useState({});const [filter,setFilter]=useState('All');const cart=useCart();
  useEffect(()=>{Promise.all([api.products(),api.settings()]).then(([a,b])=>{setItems(a);setSettings(b)}).catch(()=>{})},[]);
  const cats=['All',...new Set(items.map(x=>x.category).filter(Boolean))];const shown=useMemo(()=>filter==='All'?items:items.filter(x=>x.category===filter),[items,filter]);const sym=settings.currency_symbol||'$';
  return <><Seo title="Book Services & Packages | ARTAU Painting & Renovation" description="Browse and book ARTAU painting, renovation and handyman service packages. Pricing and availability are managed directly by ARTAU." canonical="https://artaurenovation.com.au/products"/>
    <section className="page-hero"><div className="container"><p className="eyebrow">Book online</p><h1>Services, packages & products.</h1><p className="lead">Choose a listed package, add it to your booking cart and send your preferred date. For custom work, request a quote.</p></div></section>
    <section className="section"><div className="container"><div className="filters">{cats.map(c=><button key={c} className={filter===c?'active':''} onClick={()=>setFilter(c)}>{c}</button>)}</div>
      {shown.length?<div className="product-grid">{shown.map(x=>{const effective=Number(x.sale_price)>0?x.sale_price:x.price;return <article className="product-card" key={x.id}>{x.image?<img src={x.image} alt={x.name}/>:<div className="product-placeholder">ARTAU</div>}<div className="product-body"><span className="product-cat">{x.category||'Service'}</span><h2><Link to={`/products/${x.slug}`}>{x.name}</Link></h2><p>{x.short_description}</p><div className="price-line">{Number(x.sale_price)>0&&<del>{money(x.price,sym)}</del>}<strong>{Number(effective)>0?money(effective,sym):'Request quote'}</strong>{Number(effective)>0&&<small>/ {x.price_unit||'each'}</small>}</div><div className="product-actions"><Link className="btn ghost" to={`/products/${x.slug}`}>Details</Link>{Number(x.bookable)!==0&&<button className="btn primary" onClick={()=>cart.add(x)}>Add to booking</button>}</div></div></article>})}</div>:<div className="empty-state">No online packages are published yet. Use the contact page for a custom quote.</div>}
    </div></section></>;
}

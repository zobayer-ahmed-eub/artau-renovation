import React,{useEffect,useMemo,useState} from 'react';
import Seo from '../components/Seo';
import { api } from '../api';
export default function Projects(){
 const [projects,setProjects]=useState([]); const [filter,setFilter]=useState('All');
 useEffect(()=>{api.projects().then(setProjects).catch(()=>{});},[]);
 const cats=['All',...Array.from(new Set(projects.map(p=>p.category).filter(Boolean)))];
 const items=useMemo(()=>filter==='All'?projects:projects.filter(p=>p.category===filter),[projects,filter]);
 return <><Seo title="Painting & Renovation Projects | ARTAU" description="View painting, renovation and handyman projects completed by ARTAU Painting & Renovation." canonical="https://artaurenovation.com.au/projects"/>
 <section className="page-hero"><div className="container narrow"><p className="eyebrow">Our work</p><h1>Projects</h1><p className="lead">A growing collection of painting, renovation and property improvement work.</p></div></section>
 <section className="section"><div className="container"><div className="filters">{cats.map(c=><button className={filter===c?'active':''} onClick={()=>setFilter(c)} key={c}>{c}</button>)}</div><div className="project-grid">{items.map(p=><article className="project-card" key={p.id}><div className="project-image">{p.cover_image?<img src={p.cover_image} alt={`${p.title} — ${p.category}`}/>:<div className="image-placeholder">Add project image in Admin</div>}</div><div className="project-meta"><span>{p.category}</span><h3>{p.title}</h3>{p.description&&<p>{p.description}</p>}{p.suburb&&<small>{p.suburb}</small>}</div></article>)}</div>{items.length===0&&<div className="empty-state">Project photos can be added from the admin dashboard.</div>}</div></section></>
}

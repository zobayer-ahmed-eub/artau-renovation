import React,{useState} from 'react';
import { useLocation, useOutletContext } from 'react-router-dom';
import Seo from '../components/Seo';
import { api } from '../api';

export default function Contact(){
 const {settings,services=[]}=useOutletContext();
 const loc=useLocation();
 const q=new URLSearchParams(loc.search);
 const [status,setStatus]=useState('');
 const [form,setForm]=useState({name:'',phone:'',email:'',suburb:'',service:q.get('service')||'',message:''});
 const update=e=>setForm({...form,[e.target.name]:e.target.value});
 const submit=async e=>{e.preventDefault();setStatus('Sending…');try{await api.enquiry(form);setStatus('Thanks — your enquiry has been received.');setForm({name:'',phone:'',email:'',suburb:'',service:'',message:''});}catch(err){setStatus(err.message||'Unable to send right now.');}};
 return <><Seo title="Request a Free Quote | ARTAU Painting & Renovation" description="Contact ARTAU Painting & Renovation for a painting, renovation or handyman quote. Tell us about your job and preferred timing." canonical="https://artaurenovation.com.au/contact"/>
 <section className="page-hero"><div className="container narrow"><p className="eyebrow">Free quote</p><h1>Tell us about your job.</h1><p className="lead">Send the basic details and we’ll have what we need to start the conversation.</p></div></section>
 <section className="section"><div className="container contact-grid"><form className="quote-form" onSubmit={submit}><div className="form-grid"><label>Full name<input required name="name" value={form.name} onChange={update}/></label><label>Phone<input required name="phone" value={form.phone} onChange={update}/></label><label>Email<input type="email" name="email" value={form.email} onChange={update}/></label><label>Suburb / area<input name="suburb" value={form.suburb} onChange={update}/></label><label>Service<select name="service" value={form.service} onChange={update}><option value="">Select a service</option>{services.map(s=><option key={s.id||s.slug} value={s.slug}>{s.title}</option>)}<option value="other">Other</option></select></label><label className="wide">What do you need?<textarea required rows="6" name="message" value={form.message} onChange={update}/></label></div><button className="btn primary" type="submit">Send enquiry</button>{status&&<p className="form-status">{status}</p>}</form><aside className="contact-card"><h3>ARTAU Painting & Renovation</h3><p>Painting • Renovation • Handyman</p>{settings.phone&&<a href={`tel:${settings.phone}`}>{settings.phone}</a>}{settings.email&&<a href={`mailto:${settings.email}`}>{settings.email}</a>}<span>{settings.service_area||'Australia'}</span><small>Business details can be updated from the admin dashboard.</small></aside></div></section></>
}

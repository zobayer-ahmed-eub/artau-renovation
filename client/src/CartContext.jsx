import React,{createContext,useContext,useEffect,useMemo,useState} from 'react';
const CartContext=createContext(null);
export function CartProvider({children}){
  const [items,setItems]=useState(()=>{try{return JSON.parse(localStorage.getItem('artau_cart')||'[]')}catch{return []}});
  useEffect(()=>localStorage.setItem('artau_cart',JSON.stringify(items)),[items]);
  const add=(product,qty=1)=>setItems(prev=>{const found=prev.find(x=>x.id===product.id);return found?prev.map(x=>x.id===product.id?{...x,qty:Math.min(50,x.qty+qty)}:x):[...prev,{id:product.id,slug:product.slug,name:product.name,price:Number(product.sale_price)>0?Number(product.sale_price):Number(product.price||0),price_unit:product.price_unit||'each',image:product.image||'',qty}]});
  const update=(id,qty)=>setItems(prev=>qty<=0?prev.filter(x=>x.id!==id):prev.map(x=>x.id===id?{...x,qty:Math.min(50,qty)}:x));
  const remove=id=>setItems(prev=>prev.filter(x=>x.id!==id));
  const clear=()=>setItems([]);
  const count=items.reduce((a,x)=>a+x.qty,0); const subtotal=items.reduce((a,x)=>a+x.qty*x.price,0);
  const value=useMemo(()=>({items,add,update,remove,clear,count,subtotal}),[items,count,subtotal]);
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}
export const useCart=()=>useContext(CartContext);

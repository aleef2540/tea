import { useState,useEffect  } from 'react'
import reactLogo from './assets/react.svg'
import viteLogo from '/vite.svg'
import './App.css'

//import React, { useEffect, useState } from "react";

// ---------- Types ----------
type MenuItem = {
  id: string;
  name: string;
  price: number;
};

type CartItem = MenuItem & {
  qty: number;
};

type Order = {
  id: string;
  customer: string;
  cart: CartItem[];
  total: number;
  createdAt: string;
  status: "paid" | "refunded";
};

type InventoryItem = {
  id: string;
  name: string;
  qty: number;
};

// ----------------------------------------------------------

export default function BubbleTeaPOS() {
  // --- Local storage keys ---
  const MENU_KEY = "bt_menu_v1";
  const ORDERS_KEY = "bt_orders_v1";
  const INVENTORY_KEY = "bt_inventory_v1";

  // --- Sample initial data ---
  const sampleMenu: MenuItem[] = [
    { id: "m1", name: "ชานมไข่มุก (Regular)", price: 50 },
    { id: "m2", name: "ชาน้ำตาลทรายแดง", price: 55 },
    { id: "m3", name: "ชาเขียวมัทฉะ", price: 65 },
  ];

  const sampleInventory: InventoryItem[] = [
    { id: "i1", name: "นมผง", qty: 20 },
    { id: "i2", name: "ไข่มุก", qty: 50 },
    { id: "i3", name: "น้ำเชื่อม", qty: 30 },
  ];

  // --- State ---
  const [menu, setMenu] = useState<MenuItem[]>(() => {
    const raw = localStorage.getItem(MENU_KEY);
    return raw ? JSON.parse(raw) : sampleMenu;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const raw = localStorage.getItem(ORDERS_KEY);
    return raw ? JSON.parse(raw) : [];
  });

  const [inventory, setInventory] = useState<InventoryItem[]>(() => {
    const raw = localStorage.getItem(INVENTORY_KEY);
    return raw ? JSON.parse(raw) : sampleInventory;
  });

  const [cart, setCart] = useState<CartItem[]>([]);
  const [activeTab, setActiveTab] = useState<"pos" | "menu" | "orders" | "inventory">("pos");

  // Form states
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState<number>(0);
  const [invName, setInvName] = useState("");
  const [invQty, setInvQty] = useState<number>(0);

  // Persist changes
  useEffect(() => {
    localStorage.setItem(MENU_KEY, JSON.stringify(menu));
  }, [menu]);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem(INVENTORY_KEY, JSON.stringify(inventory));
  }, [inventory]);

  // --- POS actions ---
  function addToCart(item: MenuItem) {
    setCart((c) => {
      const existing = c.find((x) => x.id === item.id);
      if (existing) {
        return c.map((x) =>
          x.id === item.id ? { ...x, qty: x.qty + 1 } : x
        );
      }
      return [...c, { ...item, qty: 1 }];
    });
  }

  function changeQty(itemId: string, qty: number) {
    setCart((c) =>
      c.map((x) => (x.id === itemId ? { ...x, qty } : x)).filter((x) => x.qty > 0)
    );
  }

  function clearCart() {
    setCart([]);
  }

  function doCheckout(customer = "walk-in") {
    if (cart.length === 0) return alert("ตะกร้าว่าง");

    const total = cart.reduce((s, it) => s + it.price * it.qty, 0);
    const id = "o_" + Date.now();

    const order: Order = {
      id,
      customer,
      cart,
      total,
      createdAt: new Date().toISOString(),
      status: "paid",
    };

    // Update inventory
    const newInventory = [...inventory];
    cart.forEach((ci) => {
      const pearl = newInventory.find((x) => x.name === "ไข่มุก");
      if (pearl) pearl.qty = Math.max(0, pearl.qty - ci.qty);

      const milk = newInventory.find((x) => x.name === "นมผง");
      if (milk) milk.qty = Math.max(0, milk.qty - ci.qty);
    });

    setInventory(newInventory);
    setOrders((o) => [order, ...o]);
    clearCart();
    alert(`บันทึกออเดอร์สำเร็จ — ยอด ${total} บาท`);
  }

  // --- Menu admin ---
  function addMenuItem() {
    if (!newItemName || newItemPrice <= 0)
      return alert("กรุณากรอกชื่อและราคาถูกต้อง");

    setMenu((m) => [
      ...m,
      { id: "m_" + Date.now(), name: newItemName, price: Number(newItemPrice) },
    ]);

    setNewItemName("");
    setNewItemPrice(0);
  }

  function deleteMenuItem(id: string) {
    if (!confirm("ลบเมนูนี้จริงหรือไม่?")) return;
    setMenu((m) => m.filter((x) => x.id !== id));
  }

  // --- Inventory admin ---
  function addInventoryItem() {
    if (!invName || invQty <= 0) return alert("กรุณากรอกข้อมูลสต็อก");

    setInventory((inv) => [
      ...inv,
      { id: "inv_" + Date.now(), name: invName, qty: invQty },
    ]);

    setInvName("");
    setInvQty(0);
  }

  function changeStock(id: string, qty: number) {
    setInventory((inv) =>
      inv.map((i) => (i.id === id ? { ...i, qty } : i))
    );
  }

  // --- Orders admin actions ---
  function markRefund(id: string) {
    setOrders((o) =>
      o.map((ord) =>
        ord.id === id ? { ...ord, status: "refunded" } : ord
      )
    );
  }

  // --- Metrics ---
  const todayTotal = orders.reduce((s, o) => s + o.total, 0);
  const totalOrders = orders.length;

  // ----------------------------------------------------------

  return (
    <div className="min-h-screen bg-slate-50 p-6 text-slate-800">
      <div className="max-w-6xl mx-auto">
        <header className=" mb-6">
          
          <h1 className="text-2xl font-bold text-center mb-10">พันธุ์ทาง</h1>
          <nav className="space-x-2">
            <button
              onClick={() => setActiveTab("pos")}
              className={`px-3 py-1 rounded ${
                activeTab === "pos" ? "!bg-slate-800 text-white" : "bg-white shadow"
              }`}
            >
              POS
            </button>
            <button
              onClick={() => setActiveTab("menu")}
              className={`px-3 py-1 rounded ${
                activeTab === "menu" ? "!bg-slate-800 text-white" : "bg-white shadow"
              }`}
            >
              เมนู
            </button>
            <button
              onClick={() => setActiveTab("orders")}
              className={`px-3 py-1 rounded ${
                activeTab === "orders" ? "!bg-slate-800 text-white" : "bg-white shadow"
              }`}
            >
              ออเดอร์
            </button>
            <button
              onClick={() => setActiveTab("inventory")}
              className={`px-3 py-1 rounded ${
                activeTab === "inventory" ? "!bg-slate-800 text-white" : "bg-white shadow"
              }`}
            >
              สต็อก
            </button>
          </nav>
        </header>

        {/* Dashboard */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="p-4 bg-white rounded shadow">
            <div className="text-sm">ยอดรวมทั้งหมด</div>
            <div className="text-xl font-bold">{todayTotal} ฿</div>
          </div>
          <div className="p-4 bg-white rounded shadow">
            <div className="text-sm">จำนวนออเดอร์</div>
            <div className="text-xl font-bold">{totalOrders}</div>
          </div>
          <div className="p-4 bg-white rounded shadow">
            <div className="text-sm">สินค้าคงเหลือ</div>
            <div className="text-xl font-bold">
              {inventory.reduce((s, i) => s + i.qty, 0)}
            </div>
          </div>
        </section>

        {/* Content */}
        <main className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left side */}
          <div className="lg:col-span-2">
            {/* POS */}
            {activeTab === "pos" && (
              <div className="bg-white p-4 rounded shadow">
                <h2 className="font-semibold mb-3">POS — เลือกเมนู</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {menu.map((m) => (
                    <button
                      key={m.id}
                      onClick={() => addToCart(m)}
                      className="p-3 bg-slate-100 rounded hover:shadow"
                    >
                      <div className="font-medium">{m.name}</div>
                      <div className="text-sm">{m.price} ฿</div>
                    </button>
                  ))}
                </div>

                {/* Cart */}
                <div className="mt-4">
                  <h3 className="font-medium">ตะกร้า</h3>
                  <div className="space-y-2 mt-2">
                    {cart.length === 0 && (
                      <div className="text-sm text-slate-500">
                        ยังไม่มีสินค้า
                      </div>
                    )}

                    {cart.map((c) => (
                      <div
                        key={c.id}
                        className="flex items-center justify-between bg-slate-50 p-2 rounded"
                      >
                        <div>
                          <div className="font-medium">{c.name}</div>
                          <div className="text-sm">{c.price} ฿</div>
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            value={c.qty}
                            min={1}
                            onChange={(e) =>
                              changeQty(c.id, Number(e.target.value) || 1)
                            }
                            className="w-16 p-1 rounded border"
                          />
                          <div className="font-semibold">
                            {c.price * c.qty} ฿
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Cart buttons */}
                    {cart.length > 0 && (
                      <div className="mt-3 flex gap-2">
                        <button
                          onClick={() => doCheckout()}
                          className="px-4 py-2 bg-emerald-600 text-white rounded"
                        >
                          ชำระเงิน
                        </button>
                        <button
                          onClick={() => clearCart()}
                          className="px-4 py-2 bg-red-500 text-white rounded"
                        >
                          ยกเลิก
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Menu admin */}
            {activeTab === "menu" && (
              <div className="bg-white p-4 rounded shadow">
                <h2 className="font-semibold mb-3">จัดการเมนู</h2>

                <div className="flex gap-2 mb-4">
                  <input
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                    placeholder="ชื่อเมนู"
                    className="p-2 rounded border flex-1"
                  />
                  <input
                    value={newItemPrice}
                    type="number"
                    onChange={(e) => setNewItemPrice(Number(e.target.value))}
                    placeholder="ราคา"
                    className="p-2 rounded border w-28"
                  />
                  <button
                    onClick={addMenuItem}
                    className="px-4 py-2 bg-sky-600 text-white rounded"
                  >
                    เพิ่ม
                  </button>
                </div>

                <div className="space-y-2">
                  {menu.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between p-2 bg-slate-50 rounded"
                    >
                      <div>
                        <div className="font-medium">{m.name}</div>
                        <div className="text-sm">{m.price} ฿</div>
                      </div>
                      <button
                        onClick={() => deleteMenuItem(m.id)}
                        className="px-3 py-1 bg-red-500 text-white rounded"
                      >
                        ลบ
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Orders */}
            {activeTab === "orders" && (
              <div className="bg-white p-4 rounded shadow">
                <h2 className="font-semibold mb-3">รายการออเดอร์</h2>

                <div className="space-y-3">
                  {orders.length === 0 && (
                    <div className="text-sm text-slate-500">
                      ยังไม่มีออเดอร์
                    </div>
                  )}

                  {orders.map((o) => (
                    <div key={o.id} className="p-3 bg-slate-50 rounded">
                      <div className="flex justify-between">
                        <div>
                          <div className="font-medium">
                            {o.customer} —{" "}
                            {new Date(o.createdAt).toLocaleString()}
                          </div>
                          <div className="text-sm">
                            {o.cart
                              .map((ci) => `${ci.name} x${ci.qty}`)
                              .join(", ")}
                          </div>
                        </div>

                        <div className="text-right">
                          <div className="font-semibold">{o.total} ฿</div>
                          <div className="text-sm">{o.status}</div>

                          <button
                            onClick={() => markRefund(o.id)}
                            className="mt-2 px-2 py-1 bg-yellow-500 text-white rounded"
                          >
                            คืนเงิน
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* ----- Right Sidebar: Inventory ----- */}
          <aside>
            <div className="bg-white p-4 rounded shadow mb-4">
              <h3 className="font-semibold">สต็อก</h3>

              <div className="space-y-2 mt-2">
                {inventory.map((it) => (
                  <div
                    key={it.id}
                    className="flex items-center justify-between"
                  >
                    <div>
                      <div className="font-medium">{it.name}</div>
                      <div className="text-sm">{it.qty}</div>
                    </div>

                    <input
                      type="number"
                      className="w-20 p-1 rounded border"
                      value={it.qty}
                      onChange={(e) =>
                        changeStock(it.id, Number(e.target.value) || 0)
                      }
                    />
                  </div>
                ))}
              </div>

              {/* Add inventory */}
              <div className="mt-3">
                <input
                  value={invName}
                  onChange={(e) => setInvName(e.target.value)}
                  placeholder="ชื่อสินค้า"
                  className="p-2 rounded border w-full mb-2"
                />
                <input
                  value={invQty}
                  type="number"
                  onChange={(e) => setInvQty(Number(e.target.value))}
                  placeholder="จำนวน"
                  className="p-2 rounded border w-full mb-2"
                />
                <button
                  onClick={addInventoryItem}
                  className="w-full px-3 py-2 bg-indigo-600 text-white rounded"
                >
                  เพิ่มสต็อก
                </button>
              </div>
            </div>

            {/* Shortcuts */}
            <div className="bg-white p-4 rounded shadow">
              <h4 className="font-semibold">ทางลัด</h4>
              <div className="mt-2 flex flex-col gap-2">
                <button
                  onClick={() => {
                    setActiveTab("pos");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-3 py-2 rounded bg-slate-100"
                >
                  ไปหน้า POS
                </button>
                <button
                  onClick={() => {
                    setActiveTab("menu");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-3 py-2 rounded bg-slate-100"
                >
                  จัดการเมนู
                </button>
                <button
                  onClick={() => {
                    setActiveTab("orders");
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="px-3 py-2 rounded bg-slate-100"
                >
                  ดูออเดอร์
                </button>
              </div>
            </div>
          </aside>
        </main>

        <footer className="mt-6 text-center text-sm text-slate-500">
          BubbleTeaPOS Prototype — ใช้ localStorage เป็น backend.  
          พร้อมต่อ Firebase / API ภายนอก
        </footer>
      </div>
    </div>
  );
}

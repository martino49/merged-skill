import { useState } from "react";
import { Route, Routes } from "react-router-dom";

export function Invoices() {
  const [query, setQuery] = useState("");
  return (
    <div className="screen" onClick={openDrawer}>
      <nav id="invoice-nav">
        <a href="/invoices/new">New invoice</a>
      </nav>
      <Routes>
        <Route path="/invoices" element={<Invoices />} />
      </Routes>
      <form id="invoice-form" onSubmit={save}>
        <input name="query" value={query} onChange={(event) => setQuery(event.target.value)} />
        <button type="submit" data-testid="save-button" onClick={save}>
          Save
        </button>
      </form>
    </div>
  );
}
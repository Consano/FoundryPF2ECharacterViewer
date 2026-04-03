import React, { useState } from 'react';
import { Analytics } from '@vercel/analytics/react';

export default function App() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [isDragging, setIsDragging] = useState(false);

  // File Processing
  const processFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = JSON.parse(event.target.result);
        setData(json);
        setError(null);
      } catch (err) {
        setError("Invalid JSON file format.");
      }
    };
    reader.readAsText(file);
  };

  // Drag and Drop Handlers
  const handleDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragging(true);
    } else if (e.type === "dragleave") {
      setIsDragging(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  if (error) return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 text-slate-300">
      <div className="bg-red-900/20 border border-red-500/50 p-6 rounded-xl text-center">
        <p className="text-red-400 mb-4 font-mono">{error}</p>
        <button onClick={() => setError(null)} className="text-amber-500 underline hover:text-amber-400">Try Again</button>
      </div>
    </div>
  );

  if (!data) return (
    <div 
      className={`min-h-screen transition-colors duration-300 flex flex-col items-center justify-center p-4 ${isDragging ? 'bg-amber-900/20' : 'bg-slate-950'}`}
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
    >
      <div className={`max-w-xl w-full p-12 border-2 border-dashed rounded-3xl text-center transition-all ${isDragging ? 'border-amber-500 bg-amber-500/5 scale-105' : 'border-slate-800'}`}>
        <h1 className="text-amber-500 text-3xl font-serif mb-2 uppercase tracking-widest">Character Viewer</h1>
        <p className="text-slate-500 mb-8 text-sm uppercase tracking-tighter">Drag your Foundry .json export here</p>
        
        <label className="cursor-pointer bg-amber-600 hover:bg-amber-500 text-white px-10 py-4 rounded-full font-bold transition-all shadow-lg active:scale-95 inline-block">
          Or Select File
          <input type="file" onChange={(e) => processFile(e.target.files[0])} className="hidden" accept=".json" />
        </label>
      </div>
    </div>
  );

  const system = data?.system ?? {};
  const items = data?.items ?? [];
  const charClass = items.find(i => i.type === 'class')?.name ?? "Adventurer";
  const ancestry = items.find(i => i.type === 'ancestry')?.name ?? "";

  // Wealth Logic - Modified to store separate breakdown
  const getQty = (slug, isSlug = true) => 
    items.find(i => (isSlug ? i.system?.slug === slug : i.name === slug))?.system?.quantity ?? 0;

  const wealth = {
    pp: { onHand: getQty('platinum-pieces'), banked: getQty('Coffer (Platinum)', false) },
    gp: { onHand: getQty('gold-pieces'), banked: getQty('Coffer (Gold)', false) },
    sp: { onHand: getQty('silver-pieces'), banked: getQty('Coffer (Silver)', false) },
    cp: { onHand: getQty('copper-pieces'), banked: getQty('Coffer (Copper)', false) }
  };

  // Spellcasting and Focus
  const spellEntries = items.filter(i => i.type === 'spellcastingEntry');
  const allSpells = items.filter(i => i.type === 'spell');
  const focusValue = system.resources?.focus?.value ?? 0;
  const focusMax = system.resources?.focus?.max ?? 0;
  const showFocus = focusMax > 0 || focusValue > 0;

  // Inventory Filtering
  const currencyItems = ['platinum-pieces', 'gold-pieces', 'silver-pieces', 'copper-pieces', 'Coffer (Platinum)', 'Coffer (Gold)', 'Coffer (Silver)', 'Coffer (Copper)'];
  const isDisplayable = (i) => 
    !currencyItems.includes(i.system?.slug) && 
    !currencyItems.includes(i.name) && 
    !['backpack', 'feat', 'ancestry', 'heritage', 'background', 'class', 'deity', 'lore', 'action', 'effect', 'spellcastingEntry', 'spell'].includes(i.type);
  
  const containers = items.filter(i => i.type === 'backpack');
  const itemsByContainer = (id) => items.filter(i => i.system?.containerId === id && isDisplayable(i));
  const uncontainedItems = items.filter(i => !i.system?.containerId && isDisplayable(i));

  return (
    <div className="min-h-screen bg-slate-950 text-slate-200 p-4 md:p-8 font-sans">
      <Analytics />
      <div className="max-w-5xl mx-auto space-y-8">
        
        {/* TOPBAR */}
        <header className="bg-slate-900 border-b-2 border-amber-500 p-8 rounded-t-3xl flex flex-col md:flex-row justify-between items-center gap-6 shadow-2xl backdrop-blur-md">
          <div>
            <h1 className="text-5xl font-serif text-amber-400 uppercase tracking-tighter leading-none mb-2">{data.name}</h1>
            <p className="text-slate-400 text-lg uppercase tracking-widest font-light">
              Level {system.details?.level?.value ?? 1} {ancestry} <span className="text-amber-500/80 font-bold">{charClass}</span>
            </p>
          </div>
          <div className="flex gap-4">
            <StatPill label="Hit Points" value={system.attributes?.hp?.value ?? 0} sub="Total" color="text-emerald-400" />
            {showFocus && (
              <StatPill 
                label="Focus Pool" 
                value={focusValue} 
                sub={focusMax > 0 ? `/ ${focusMax}` : "Points"} 
                color="text-purple-400" 
              />
            )}
            <StatPill label="Hero Points" value={system.resources?.heroPoints?.value ?? 0} sub="/ 3" color="text-amber-400" />
          </div>
        </header>

        {/* WEALTH SECTION - Updated to pass tooltips */}
        <Section title="Total Wealth (Banked + On-Hand)">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 font-mono">
            <WealthBox 
              label="Platinum" 
              value={wealth.pp.onHand + wealth.pp.banked} 
              color="text-slate-300" 
              tooltip={`On-Hand: ${wealth.pp.onHand} | Banked: ${wealth.pp.banked}`}
            />
            <WealthBox 
              label="Gold" 
              value={wealth.gp.onHand + wealth.gp.banked} 
              color="text-yellow-500" 
              tooltip={`On-Hand: ${wealth.gp.onHand} | Banked: ${wealth.gp.banked}`}
            />
            <WealthBox 
              label="Silver" 
              value={wealth.sp.onHand + wealth.sp.banked} 
              color="text-slate-400" 
              tooltip={`On-Hand: ${wealth.sp.onHand} | Banked: ${wealth.sp.banked}`}
            />
            <WealthBox 
              label="Copper" 
              value={wealth.cp.onHand + wealth.cp.banked} 
              color="text-orange-600" 
              tooltip={`On-Hand: ${wealth.cp.onHand} | Banked: ${wealth.cp.banked}`}
            />
          </div>
        </Section>

        {/* SPELLCASTING */}
        {spellEntries.length > 0 && (
          <Section title="Spellcasting">
            <div className="space-y-6">
              {spellEntries.map(entry => (
                <div key={entry._id} className="bg-slate-900/50 rounded-2xl p-5 border border-purple-500/20 shadow-inner">
                  <h3 className="text-purple-400 font-bold text-xs uppercase mb-4 tracking-widest flex items-center gap-3">
                    <div className="w-1.5 h-1.5 bg-purple-500 rounded-full shadow-[0_0_8px_rgba(168,85,247,0.8)]"></div>
                    {entry.name}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {allSpells.filter(s => s.system.location.value === entry._id).map(spell => (
                      <div key={spell._id} className="group relative bg-slate-900 p-3 rounded-xl border border-slate-800 hover:border-purple-500/50 transition-all cursor-help flex justify-between items-center">
                        <div className="flex items-center gap-3">
                          <span className={`text-[9px] font-black px-1.5 py-0.5 rounded leading-none ${spell.system.traits.value.includes('cantrip') ? 'bg-slate-800 text-slate-500' : 'bg-purple-950 text-purple-300'}`}>
                            {spell.system.traits.value.includes('cantrip') ? 'C' : `${spell.system.level.value}`}
                          </span>
                          <span className="text-sm font-semibold text-slate-200 tracking-tight">{spell.name}</span>
                        </div>
                        <Tooltip html={spell.system.description.value} borderColor="border-purple-500" />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        {/* INVENTORY */}
        <Section title="Equipment & Storage">
          <div className="space-y-6">
            {uncontainedItems.length > 0 && (
              <div>
                <h3 className="text-[10px] font-bold text-slate-600 uppercase mb-3 tracking-[0.3em] ml-2 italic">Carried / Equipped</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {uncontainedItems.map(item => <ItemCard key={item._id} item={item} />)}
                </div>
              </div>
            )}
            {containers.map(container => {
              const contents = itemsByContainer(container._id);
              if (contents.length === 0) return null;
              return (
                <div key={container._id} className="bg-slate-900/40 p-5 rounded-2xl border border-slate-800">
                  <h3 className="text-[11px] font-bold text-amber-500/70 uppercase mb-4 px-1 italic">
                    📦 In {container.name}
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {contents.map(item => <ItemCard key={item._id} item={item} />)}
                  </div>
                </div>
              );
            })}
          </div>
        </Section>
      </div>
    </div>
  );
}

// UI COMPONENTS
function Section({ title, children }) {
  return (
    <div className="bg-slate-900/30 p-7 rounded-3xl border border-slate-800 shadow-2xl backdrop-blur-sm ring-1 ring-white/5">
      <h2 className="text-amber-500/40 font-bold uppercase tracking-[0.3em] text-[10px] mb-6 border-b border-slate-800 pb-3">{title}</h2>
      {children}
    </div>
  );
}

function ItemCard({ item }) {
  const isWeapon = item.type === 'weapon';
  return (
    <div className="group relative bg-slate-900/80 p-4 rounded-xl border border-slate-800 hover:border-amber-500/40 transition-all cursor-help shadow-sm">
      <div className="flex justify-between items-center gap-4">
        <span className="font-semibold text-slate-200 text-sm tracking-tight">{item.name} {item.system?.quantity > 1 && <span className="text-amber-600 font-mono ml-1">×{item.system.quantity}</span>}</span>
        {isWeapon && (
          <span className="text-red-400 font-mono text-[10px] font-bold bg-red-950/20 px-2 py-0.5 rounded border border-red-500/10">
            {item.system?.damage?.dice}{item.system?.damage?.die} {item.system?.damage?.damageType?.slice(0,1).toUpperCase()}
          </span>
        )}
      </div>
      <Tooltip html={item.system?.description?.value} />
    </div>
  );
}

function Tooltip({ html, borderColor = "border-amber-600" }) {
  if (!html) return null;
  return (
    <div className={`absolute z-50 invisible group-hover:visible opacity-0 group-hover:opacity-100 bottom-full left-1/2 -translate-x-1/2 mb-4 w-80 p-6 bg-slate-900 border ${borderColor}/50 rounded-2xl shadow-[0_25px_50px_-12px_rgba(0,0,0,0.8)] transition-all pointer-events-none backdrop-blur-xl ring-1 ring-white/10`}>
      <div className="text-[11px] leading-[1.6] text-slate-300 prose prose-invert max-h-72 overflow-y-auto scrollbar-hide" dangerouslySetInnerHTML={{ __html: html }} />
      <div className="absolute top-full left-1/2 -translate-x-1/2 border-[12px] border-transparent border-t-slate-900"></div>
    </div>
  );
}

// Updated WealthBox with Tooltip implementation
function WealthBox({ label, value, color, tooltip }) {
  return (
    <div className="group relative bg-slate-950 p-5 rounded-2xl border border-slate-800 text-center shadow-inner ring-1 ring-white/5 cursor-help">
      <div className={`text-4xl font-black tracking-tighter ${color}`}>{value}</div>
      <div className="text-[10px] text-slate-600 uppercase font-black tracking-widest mt-1">{label}</div>
      <div className="absolute z-50 invisible group-hover:visible opacity-0 group-hover:opacity-100 bottom-full left-1/2 -translate-x-1/2 mb-3 w-48 p-2 bg-slate-900 border border-slate-700 rounded-lg text-[10px] text-slate-300 shadow-2xl pointer-events-none font-mono">
        {tooltip}
      </div>
    </div>
  );
}

function StatPill({ label, value, sub, color }) {
  return (
    <div className="bg-slate-950 px-6 py-4 rounded-2xl border border-slate-800 text-center min-w-[120px] shadow-2xl ring-1 ring-white/5">
      <div className="text-[9px] text-slate-500 uppercase font-black tracking-widest mb-1 leading-none">{label}</div>
      <div className={`text-4xl font-mono font-black leading-none ${color}`}>{value}</div>
      <div className="text-[9px] text-slate-600 font-medium uppercase mt-2 tracking-tighter leading-none">{sub}</div>
    </div>
  );
}

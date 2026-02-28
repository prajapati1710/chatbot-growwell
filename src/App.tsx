/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  MessageSquare,
  Settings, 
  Users, 
  Zap, 
  QrCode, 
  Calendar, 
  Send,
  Plus,
  Trash2,
  CheckCircle2,
  XCircle,
  Loader2,
  ChevronRight,
  LogOut,
  Bell,
  RefreshCw,
  AlertCircle
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';

// --- Types ---
type View = 'dashboard' | 'customers' | 'whatsapp' | 'ai-config' | 'broadcast' | 'bookings' | 'rules';

interface Setting {
  key: string;
  value: string;
}

interface Rule {
  id: number;
  keyword: string;
  response: string;
  context_name?: string;
  next_context?: string;
  media_url?: string;
  media_type?: string;
}

interface Booking {
  id: number;
  customer_number: string;
  customer_name: string;
  booking_date: string;
  booking_time: string;
  summary: string;
  created_at: string;
}

interface Customer {
  customer_number: string;
  last_message: string;
  last_timestamp: string;
  ai_disabled: number;
}

interface ChatMessage {
  id: number;
  customer_number: string;
  role: string;
  content: string;
  timestamp: string;
}

// --- Components ---

const SidebarItem = ({ 
  icon: Icon, 
  label, 
  active, 
  onClick 
}: { 
  icon: any, 
  label: string, 
  active: boolean, 
  onClick: () => void 
}) => (
  <button
    onClick={onClick}
    className={cn(
      "w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group",
      active 
        ? "bg-growwell-green text-white shadow-lg shadow-growwell-green/20" 
        : "text-slate-500 hover:bg-slate-100 hover:text-slate-900"
    )}
  >
    <Icon size={20} className={cn("transition-transform group-hover:scale-110", active ? "text-white" : "text-slate-400")} />
    <span className="font-medium">{label}</span>
    {active && <motion.div layoutId="active-pill" className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />}
  </button>
);

const Card = ({ children, className, title, subtitle }: { children: React.ReactNode, className?: string, title?: string, subtitle?: string }) => (
  <div className={cn("bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden", className)}>
    {(title || subtitle) && (
      <div className="px-6 py-4 border-bottom border-slate-100 bg-slate-50/50">
        {title && <h3 className="text-lg font-semibold text-slate-900">{title}</h3>}
        {subtitle && <p className="text-sm text-slate-500">{subtitle}</p>}
      </div>
    )}
    <div className="p-6">
      {children}
    </div>
  </div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  className, 
  disabled,
  loading
}: { 
  children: React.ReactNode, 
  onClick?: () => void, 
  variant?: 'primary' | 'secondary' | 'danger' | 'outline',
  className?: string,
  disabled?: boolean,
  loading?: boolean
}) => {
  const variants = {
    primary: "bg-growwell-green text-white hover:bg-growwell-green/90 shadow-sm",
    secondary: "bg-slate-100 text-slate-900 hover:bg-slate-200",
    danger: "bg-red-500 text-white hover:bg-red-600",
    outline: "border border-slate-200 text-slate-600 hover:bg-slate-50"
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled || loading}
      className={cn(
        "px-4 py-2 rounded-lg font-medium transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        className
      )}
    >
      {loading && <Loader2 size={18} className="animate-spin" />}
      {children}
    </button>
  );
};

// --- Views ---

const DashboardView = ({ bookings, stats }: { bookings: Booking[], stats: any }) => (
  <div className="space-y-6">
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <Card className="bg-gradient-to-br from-growwell-green to-emerald-600 text-white border-none">
        <div className="flex justify-between items-start">
          <div>
            <p className="text-growwell-green-foreground/80 font-medium">Total Bookings</p>
            <h2 className="text-4xl font-bold mt-1">{bookings.length}</h2>
          </div>
          <div className="p-3 bg-white/20 rounded-xl">
            <Calendar size={24} />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-growwell-green-foreground/90">
          <ChevronRight size={14} />
          <span>View all bookings</span>
        </div>
      </Card>
      
      <Card>
        <div className="flex justify-between items-start">
          <div>
            <p className="text-slate-500 font-medium">AI Conversations</p>
            <h2 className="text-4xl font-bold mt-1 text-slate-900">{stats?.aiConversations || 0}</h2>
          </div>
          <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
            <MessageSquare size={24} />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
          <span className={cn("font-medium", (stats?.aiGrowth || 0) >= 0 ? "text-emerald-500" : "text-red-500")}>
            {stats?.aiGrowth >= 0 ? '+' : ''}{stats?.aiGrowth || 0}%
          </span>
          <span>from last week</span>
        </div>
      </Card>

      <Card>
        <div className="flex justify-between items-start">
          <div>
            <p className="text-slate-500 font-medium">Broadcast Success</p>
            <h2 className="text-4xl font-bold mt-1 text-slate-900">{stats?.broadcastSuccess || 0}%</h2>
          </div>
          <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
            <Zap size={24} />
          </div>
        </div>
        <div className="mt-4 flex items-center gap-2 text-sm text-slate-400">
          <span className={cn("font-medium", (stats?.broadcastSuccess || 0) > 90 ? "text-emerald-500" : "text-amber-500")}>
            {stats?.broadcastStatus || 'N/A'}
          </span>
          <span>delivery rate</span>
        </div>
      </Card>
    </div>

    <Card title="Recent Bookings" subtitle="Latest appointments scheduled by AI">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="text-slate-400 text-sm uppercase tracking-wider border-b border-slate-100">
              <th className="pb-4 font-medium">Customer</th>
              <th className="pb-4 font-medium">Date & Time</th>
              <th className="pb-4 font-medium">Summary</th>
              <th className="pb-4 font-medium">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {bookings.slice(0, 5).map((booking) => (
              <tr key={booking.id} className="group hover:bg-slate-50 transition-colors">
                <td className="py-4">
                  <div className="font-medium text-slate-900">{booking.customer_name}</div>
                  <div className="text-xs text-slate-500">{booking.customer_number}</div>
                </td>
                <td className="py-4">
                  <div className="text-slate-700">{booking.booking_date}</div>
                  <div className="text-xs text-slate-500">{booking.booking_time}</div>
                </td>
                <td className="py-4 text-sm text-slate-600 max-w-xs truncate">
                  {booking.summary}
                </td>
                <td className="py-4">
                  <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700 text-xs font-medium">
                    Confirmed
                  </span>
                </td>
              </tr>
            ))}
            {bookings.length === 0 && (
              <tr>
                <td colSpan={4} className="py-8 text-center text-slate-400">No bookings yet</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </Card>
  </div>
);

const WhatsAppView = ({ status, qr, logs, heartbeat, onReconnect, onLogout, onReset }: { status: string, qr: string | null, logs: string[], heartbeat: string, onReconnect: () => void, onLogout: () => void, onReset: () => void }) => {
  const [testNumber, setTestNumber] = useState('');
  const [testMessage, setTestMessage] = useState('Hello from GrowWell AI! This is a test message.');
  const [sending, setSending] = useState(false);
  const [connectTime, setConnectTime] = useState(0);

  useEffect(() => {
    let interval: any;
    if (status === 'connecting') {
      interval = setInterval(() => {
        setConnectTime(prev => prev + 1);
      }, 1000);
    } else {
      setConnectTime(0);
    }
    return () => clearInterval(interval);
  }, [status]);

  const handleSendTest = async () => {
    if (!testNumber) return alert("Please enter a phone number");
    setSending(true);
    try {
      const res = await fetch('/api/whatsapp/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ number: testNumber, message: testMessage })
      });
      const data = await res.json();
      if (data.success) {
        alert("Test message sent successfully!");
      } else {
        alert("Error: " + data.error);
      }
    } catch (e) {
      alert("Failed to send test message");
    }
    setSending(false);
  };

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <Card title="WhatsApp Connection" subtitle="Link your device to start automating replies">
        <div className="flex flex-col items-center py-8 space-y-6">
          {status === 'qr' && qr && (
            <div className="p-4 bg-white rounded-3xl shadow-xl border border-slate-100 flex flex-col items-center">
              <img src={qr} alt="WhatsApp QR Code" className="w-64 h-64" />
              <p className="text-center text-xs text-slate-400 mt-4">Scan this code with WhatsApp on your phone</p>
              <Button variant="outline" onClick={onReset} className="mt-4 text-xs h-8">
                Reset & Try Again
              </Button>
            </div>
          )}

          {status === 'open' && (
            <div className="flex flex-col items-center space-y-4">
              <div className="w-20 h-20 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center shadow-inner">
                <Zap size={40} fill="currentColor" />
              </div>
              <div className="text-center">
                <h3 className="text-xl font-bold text-slate-900">Connected Successfully</h3>
                <p className="text-sm text-slate-500">GrowWell AI is now monitoring your messages</p>
              </div>
              <div className="flex gap-3">
                <Button variant="outline" onClick={onLogout} className="text-red-500 border-red-100 hover:bg-red-50">
                  Logout & Clear Session
                </Button>
                <Button variant="outline" onClick={onReset} className="text-slate-500">
                  Reset Connection
                </Button>
              </div>
            </div>
          )}

          {status === 'connecting' && (
            <div className="flex flex-col items-center space-y-4">
              <Loader2 className="animate-spin text-growwell-green" size={48} />
              <div className="text-center">
                <p className="text-slate-500 font-medium">Establishing connection...</p>
                {connectTime > 15 && (
                  <p className="text-xs text-amber-500 mt-1 animate-pulse">
                    This is taking longer than usual. Please wait or try a Hard Reset.
                  </p>
                )}
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={onReconnect} className="text-xs h-8">
                  Retry
                </Button>
                <Button variant="outline" onClick={onReset} className="text-xs h-8 text-red-500 border-red-100">
                  Hard Reset
                </Button>
              </div>
            </div>
          )}

          {status === 'close' && (
            <div className="flex flex-col items-center space-y-6">
              <div className="w-20 h-20 bg-slate-100 text-slate-400 rounded-full flex items-center justify-center">
                <QrCode size={40} />
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-slate-900">Not Connected</h3>
                <p className="text-sm text-slate-500">Click the button below to generate a new QR code</p>
              </div>
              <Button onClick={onReconnect} className="px-8">
                Generate QR Code
              </Button>
            </div>
          )}
        </div>
      </Card>

      {status === 'open' && (
        <Card title="Test Connection" subtitle="Send a manual message to verify sending capability">
          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Recipient Number</label>
              <input 
                type="text" 
                placeholder="e.g. 919876543210"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-growwell-green/20"
                value={testNumber}
                onChange={(e) => setTestNumber(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1">Message Content</label>
              <textarea 
                rows={2}
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none focus:ring-2 focus:ring-growwell-green/20"
                value={testMessage}
                onChange={(e) => setTestMessage(e.target.value)}
              />
            </div>
            <Button onClick={handleSendTest} loading={sending} className="w-full">
              Send Test Message
            </Button>
          </div>
        </Card>
      )}

      <Card title="Connection Logs" subtitle={`Last heartbeat: ${heartbeat ? new Date(heartbeat).toLocaleTimeString() : 'Never'}`}>
        <div className="bg-slate-900 rounded-xl p-4 font-mono text-[10px] text-emerald-400 h-64 overflow-y-auto space-y-1">
          {logs && logs.length > 0 ? (
            logs.map((log, i) => (
              <div key={i} className="border-l border-emerald-500/20 pl-2">
                {log}
              </div>
            ))
          ) : (
            <div className="text-slate-500 italic">No logs available yet...</div>
          )}
        </div>
      </Card>
    </div>
  );
};

const AIConfigView = ({ settings, onSave, hasApiKey, setHasApiKey }: { settings: Setting[], onSave: (key: string, value: string) => void, hasApiKey: boolean, setHasApiKey: (v: boolean) => void }) => {
  const [localSettings, setLocalSettings] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const s: Record<string, string> = {};
    settings.forEach(item => {
      s[item.key] = item.value;
    });
    setLocalSettings(s);
  }, [settings]);

  const getSetting = (key: string) => localSettings[key] || '';
  const updateLocal = (key: string, value: string) => {
    setLocalSettings(prev => ({ ...prev, [key]: value }));
  };

  const handleSaveAll = async () => {
    setSaving(true);
    for (const key in localSettings) {
      await onSave(key, localSettings[key]);
    }
    setSaving(false);
    alert('Settings saved successfully!');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">AI Configuration</h2>
          <p className="text-sm text-slate-500">Configure your business profile and AI behavior</p>
        </div>
        <Button onClick={handleSaveAll} loading={saving} className="px-8">
          Save All Changes
        </Button>
      </div>

      <Card title="Company Profile" subtitle="Information the AI uses to answer customer queries">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Company Name</label>
              <input 
                type="text" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
                value={getSetting('company_name')}
                onChange={(e) => updateLocal('company_name', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Company Website</label>
              <input 
                type="text" 
                placeholder="https://example.com"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
                value={getSetting('company_website')}
                onChange={(e) => updateLocal('company_website', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Phone Number</label>
              <input 
                type="text" 
                placeholder="+91 98765 43210"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
                value={getSetting('company_phone')}
                onChange={(e) => updateLocal('company_phone', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Working Hours</label>
              <input 
                type="text" 
                placeholder="Mon-Sat: 9 AM - 7 PM"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
                value={getSetting('company_working_hours')}
                onChange={(e) => updateLocal('company_working_hours', e.target.value)}
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Services Provided</label>
            <input 
              type="text" 
              placeholder="E-commerce, Lead Gen, Automation..."
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
              value={getSetting('company_services')}
              onChange={(e) => updateLocal('company_services', e.target.value)}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Business Description</label>
            <textarea 
              rows={3}
              className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
              value={getSetting('company_description')}
              onChange={(e) => updateLocal('company_description', e.target.value)}
              placeholder="Describe what your business does..."
            />
          </div>
        </div>
      </Card>

      <Card title="Airtable Integration" subtitle="Connect your Airtable base for bulk messaging automation">
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Airtable API Key</label>
              <input 
                type="password" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={getSetting('airtable_api_key')}
                onChange={(e) => updateLocal('airtable_api_key', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Base ID</label>
              <input 
                type="text" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={getSetting('airtable_base_id')}
                onChange={(e) => updateLocal('airtable_base_id', e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Table Name</label>
              <input 
                type="text" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={getSetting('airtable_table_name')}
                onChange={(e) => updateLocal('airtable_table_name', e.target.value)}
              />
            </div>
            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl">
              <div className="flex-1">
                <h4 className="font-medium text-slate-900">Daily Automation</h4>
                <p className="text-xs text-slate-500">Send 1 message every 15 mins (9 AM - 8 PM)</p>
              </div>
              <button 
                onClick={() => updateLocal('automation_enabled', getSetting('automation_enabled') === 'true' ? 'false' : 'true')}
                className={cn(
                  "w-10 h-5 rounded-full transition-colors relative",
                  getSetting('automation_enabled') === 'true' ? "bg-growwell-green" : "bg-slate-300"
                )}
              >
                <div className={cn(
                  "absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-all",
                  getSetting('automation_enabled') === 'true' ? "translate-x-5" : "translate-x-0"
                )} />
              </button>
            </div>
          </div>
        </div>
      </Card>

      <Card title="AI Behavior" subtitle="Customize how the AI interacts with your customers">
        <div className="space-y-6">
          <div className="flex items-center gap-3 p-4 bg-growwell-green/5 border border-growwell-green/10 rounded-xl">
            <div className="flex-1">
              <h4 className="font-medium text-slate-900">Global AI Auto-Replies</h4>
              <p className="text-xs text-slate-500">When disabled, the AI will not respond to any messages.</p>
            </div>
            <button 
              onClick={() => updateLocal('ai_enabled', getSetting('ai_enabled') === 'true' ? 'false' : 'true')}
              className={cn(
                "w-12 h-6 rounded-full transition-colors relative",
                getSetting('ai_enabled') === 'true' ? "bg-growwell-green" : "bg-slate-300"
              )}
            >
              <div className={cn(
                "absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all",
                getSetting('ai_enabled') === 'true' ? "translate-x-6" : "translate-x-0"
              )} />
            </button>
          </div>

          <div className="flex items-center gap-3 p-4 bg-slate-50 border border-slate-100 rounded-xl">
            <div className="flex-1">
              <h4 className="font-medium text-slate-900">Reply to Group Messages</h4>
              <p className="text-xs text-slate-500">When enabled, the AI will also respond in WhatsApp groups.</p>
            </div>
            <button 
              onClick={() => updateLocal('reply_to_groups', getSetting('reply_to_groups') === 'true' ? 'false' : 'true')}
              className={cn(
                "w-12 h-6 rounded-full transition-colors relative",
                getSetting('reply_to_groups') === 'true' ? "bg-growwell-green" : "bg-slate-300"
              )}
            >
              <div className={cn(
                "absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-all",
                getSetting('reply_to_groups') === 'true' ? "translate-x-6" : "translate-x-0"
              )} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Gemini API Key</label>
              <input 
                type="password" 
                placeholder="Paste your Gemini API Key here..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
                value={getSetting('gemini_api_key')}
                onChange={(e) => updateLocal('gemini_api_key', e.target.value)}
              />
              <p className="text-[10px] text-slate-400 mt-1">This key will be used for AI responses. If left empty, the server's default key will be used.</p>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Custom System Prompt</label>
              <textarea 
                rows={4}
                className="w-full px-4 py-2 rounded-lg border border-slate-200 focus:ring-2 focus:ring-growwell-green/20 focus:border-growwell-green outline-none transition-all"
                value={getSetting('system_prompt')}
                onChange={(e) => updateLocal('system_prompt', e.target.value)}
                placeholder="e.g. You are a helpful sales agent for a clothing brand. Your goal is to answer questions about sizes and book a free styling call..."
              />
              <p className="text-[10px] text-slate-400 mt-1">This prompt defines the AI's core personality and objectives.</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Response Tone</label>
              <select 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={getSetting('ai_tone')}
                onChange={(e) => updateLocal('ai_tone', e.target.value)}
              >
                <option>Professional</option>
                <option>Friendly</option>
                <option>Sales-Focused</option>
                <option>Helpful</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Primary Language</label>
              <select 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={getSetting('ai_language')}
                onChange={(e) => updateLocal('ai_language', e.target.value)}
              >
                <option>Hinglish</option>
                <option>English</option>
                <option>Hindi</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-slate-700 mb-1">Admin WhatsApp Number (for notifications)</label>
              <input 
                type="text" 
                placeholder="e.g. 919876543210"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={getSetting('admin_number')}
                onChange={(e) => updateLocal('admin_number', e.target.value)}
              />
            </div>
          </div>
        </div>
      </Card>

      <Card title="Test AI Agent" subtitle="Test how the AI responds without sending a WhatsApp message">
        <div className="space-y-4">
          {!hasApiKey && (
            <div className="p-4 bg-red-50 border border-red-100 rounded-xl flex items-center justify-between">
              <div className="flex gap-3 text-red-800 text-sm">
                <AlertCircle size={20} className="shrink-0" />
                <p>Gemini API Key is not selected. Please select a paid key to use AI features.</p>
              </div>
              <Button variant="danger" className="text-xs py-1 h-8" onClick={async () => {
                const aistudio = (window as any).aistudio;
                if (aistudio) {
                  await aistudio.openSelectKey();
                  setHasApiKey(true);
                }
              }}>
                Select Key
              </Button>
            </div>
          )}
          <div className="flex gap-2">
            <input 
              type="text" 
              placeholder="Type a test message (e.g. How can you help me?)"
              className="flex-1 px-4 py-2 rounded-lg border border-slate-200 outline-none"
              id="test-ai-input"
              onKeyDown={async (e) => {
                if (e.key === 'Enter') {
                  const input = e.currentTarget;
                  const output = document.getElementById('test-ai-output');
                  if (!input.value || !output) return;
                  
                  output.innerText = "Thinking...";
                  try {
                    const res = await fetch('/api/ai/test', {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify({ message: input.value })
                    });
                    const data = await res.json();
                    if (data.error) output.innerText = "Error: " + data.error;
                    else output.innerText = data.response;
                  } catch (err) {
                    output.innerText = "Error connecting to server";
                  }
                }
              }}
            />
            <Button 
              onClick={async () => {
                const input = document.getElementById('test-ai-input') as HTMLInputElement;
                const output = document.getElementById('test-ai-output');
                if (!input.value || !output) return;
                
                output.innerText = "Thinking...";
                try {
                  const res = await fetch('/api/ai/test', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ message: input.value })
                  });
                  const data = await res.json();
                  if (data.error) output.innerText = "Error: " + data.error;
                  else output.innerText = data.response;
                } catch (e) {
                  output.innerText = "Error connecting to server";
                }
              }}
            >
              Test AI
            </Button>
          </div>
          <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 min-h-[100px]">
            <p className="text-xs font-bold text-slate-400 uppercase mb-2">AI Response:</p>
            <p id="test-ai-output" className="text-sm text-slate-700 whitespace-pre-wrap italic">AI response will appear here...</p>
          </div>
        </div>
      </Card>
    </div>
  );
};

const RulesView = ({ rules, onAdd, onDelete, onUpdate }: { rules: Rule[], onAdd: (k: string, r: string, ctx?: string, nextCtx?: string, mUrl?: string, mType?: string) => void, onDelete: (id: number) => void, onUpdate: (id: number, k: string, r: string, ctx?: string, nextCtx?: string, mUrl?: string, mType?: string) => void }) => {
  const [keyword, setKeyword] = useState('');
  const [response, setResponse] = useState('');
  const [contextName, setContextName] = useState('');
  const [nextContext, setNextContext] = useState('');
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const handleEdit = (rule: Rule) => {
    setEditingId(rule.id);
    setKeyword(rule.keyword);
    setResponse(rule.response);
    setContextName(rule.context_name || '');
    setNextContext(rule.next_context || '');
    setMediaUrl(rule.media_url || null);
    setMediaType(rule.media_type || null);
  };

  const resetForm = () => {
    setEditingId(null);
    setKeyword('');
    setResponse('');
    setContextName('');
    setNextContext('');
    setMediaUrl(null);
    setMediaType(null);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMediaUrl(reader.result as string);
        setMediaType(file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = () => {
    if (editingId !== null) {
      onUpdate(editingId, keyword, response, contextName, nextContext, mediaUrl || undefined, mediaType || undefined);
    } else {
      onAdd(keyword, response, contextName, nextContext, mediaUrl || undefined, mediaType || undefined);
    }
    resetForm();
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Card title={editingId !== null ? "Edit Auto-Reply Rule" : "Advanced Auto-Reply Rules"} subtitle="Create conversational flows using keywords and context">
        <div className="space-y-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Keywords</label>
              <input 
                placeholder="e.g. hi, hello, hey" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Current Context (Optional)</label>
              <input 
                placeholder="Rule only works in this context" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={contextName}
                onChange={(e) => setContextName(e.target.value)}
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Response Message</label>
              <textarea 
                placeholder="Response message (supports multiple paragraphs)..." 
                rows={3}
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none resize-none"
                value={response}
                onChange={(e) => setResponse(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Next Context (Optional)</label>
              <input 
                placeholder="Set this context after matching" 
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={nextContext}
                onChange={(e) => setNextContext(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Attach Media (Optional)</label>
              <div className="flex items-center gap-2">
                <div className="flex-1 relative">
                  <input 
                    type="file" 
                    accept="image/*,application/pdf"
                    className="absolute inset-0 opacity-0 cursor-pointer"
                    onChange={handleFileChange}
                  />
                  <div className="px-4 py-2 rounded-lg border border-slate-200 text-sm text-slate-500 truncate bg-white">
                    {mediaUrl ? (mediaType?.includes('image') ? "🖼️ Image Attached" : "📄 PDF Attached") : "Click to attach Image/PDF"}
                  </div>
                </div>
                {mediaUrl && (
                  <button 
                    onClick={() => { setMediaUrl(null); setMediaType(null); }}
                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>
            </div>
            <div className="flex items-end gap-2">
              <Button onClick={handleSubmit} className="flex-1">
                {editingId !== null ? <CheckCircle2 size={18} /> : <Plus size={18} />}
                {editingId !== null ? "Update Rule" : "Add Advanced Rule"}
              </Button>
              {editingId !== null && (
                <Button variant="outline" onClick={resetForm} className="text-slate-500">
                  Cancel
                </Button>
              )}
            </div>
          </div>
          <div className="p-3 bg-blue-50 border border-blue-100 rounded-lg text-[10px] text-blue-700 leading-relaxed">
            <p className="font-bold mb-1">How Context Works:</p>
            <p>1. <b>Global Rules:</b> Leave "Current Context" empty. These work anytime.</p>
            <p>2. <b>Flows:</b> Set "Next Context" in Rule A. Then create Rule B with "Current Context" matching Rule A's next context. Rule B will only trigger after Rule A.</p>
          </div>
        </div>

        <div className="space-y-3">
          {rules.map(rule => (
            <div key={rule.id} className={cn(
              "flex items-center justify-between p-4 rounded-xl border transition-all group",
              editingId === rule.id ? "bg-growwell-green/5 border-growwell-green shadow-sm" : "bg-slate-50 border-slate-100"
            )}>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <div className="flex flex-wrap gap-1">
                    {rule.keyword.split(',').map((k, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-growwell-green/10 text-growwell-green text-[10px] font-bold rounded uppercase tracking-wider">
                        {k.trim()}
                      </span>
                    ))}
                  </div>
                  {rule.context_name && (
                    <span className="px-2 py-0.5 bg-amber-100 text-amber-700 text-[10px] font-bold rounded border border-amber-200">
                      IN: {rule.context_name}
                    </span>
                  )}
                  {rule.next_context && (
                    <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded border border-blue-200">
                      NEXT: {rule.next_context}
                    </span>
                  )}
                  {rule.media_url && (
                    <span className="px-2 py-0.5 bg-purple-100 text-purple-700 text-[10px] font-bold rounded border border-purple-200">
                      {rule.media_type?.includes('image') ? "IMAGE" : "PDF"}
                    </span>
                  )}
                </div>
                <p className="text-slate-700 whitespace-pre-wrap text-sm">{rule.response}</p>
              </div>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button 
                  onClick={() => handleEdit(rule)}
                  className="p-2 text-slate-400 hover:text-growwell-green hover:bg-growwell-green/10 rounded-lg transition-all"
                  title="Edit Rule"
                >
                  <Settings size={18} />
                </button>
                <button 
                  onClick={() => onDelete(rule.id)}
                  className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-all"
                  title="Delete Rule"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
          ))}
          {rules.length === 0 && (
            <div className="py-12 text-center text-slate-400">
              No custom rules set. AI will handle all messages.
            </div>
          )}
        </div>
      </Card>
    </div>
  );
};

const BroadcastView = ({ settings, onSave }: { settings: Setting[], onSave: (key: string, value: string) => void }) => {
  const [numbers, setNumbers] = useState('');
  const [airtableNumbers, setAirtableNumbers] = useState<any[]>([]);
  const [message, setMessage] = useState('');
  const [message2, setMessage2] = useState('');
  const [media, setMedia] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [delay, setDelay] = useState('10');
  const [batchSize, setBatchSize] = useState('1');
  const [batchDelay, setBatchDelay] = useState('0');
  const [loadingAirtable, setLoadingAirtable] = useState(false);
  const [broadcastStatus, setBroadcastStatus] = useState<any>(null);

  useEffect(() => {
    const s: Record<string, string> = {};
    settings.forEach(item => {
      s[item.key] = item.value;
    });
    if (s.broadcast_message) setMessage(s.broadcast_message);
    if (s.broadcast_message2) setMessage2(s.broadcast_message2);
    if (s.broadcast_delay) setDelay(s.broadcast_delay);
    if (s.broadcast_batch_size) setBatchSize(s.broadcast_batch_size);
    if (s.broadcast_batch_delay) setBatchDelay(s.broadcast_batch_delay);
  }, [settings]);

  const handleSaveSettings = async () => {
    setSaving(true);
    await onSave('broadcast_message', message);
    await onSave('broadcast_message2', message2);
    await onSave('broadcast_delay', delay);
    await onSave('broadcast_batch_size', batchSize);
    await onSave('broadcast_batch_delay', batchDelay);
    setSaving(false);
    alert('Broadcast settings saved!');
  };

  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('/api/broadcast/status');
        if (res.ok) {
          const data = await res.json();
          setBroadcastStatus(data);
        }
      } catch (e) {}
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMedia(reader.result as string);
        setMediaType(file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const fetchAirtablePending = async () => {
    setLoadingAirtable(true);
    try {
      const res = await fetch('/api/airtable/pending');
      if (!res.ok) throw new Error('Airtable not configured or error fetching');
      
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response. Please check if the server is running.");
      }

      const data = await res.json();
      setAirtableNumbers(data);
      setNumbers(data.map((r: any) => r.number).join('\n'));
      alert(`Fetched ${data.length} pending numbers from Airtable!`);
    } catch (e: any) {
      alert(e.message);
    } finally {
      setLoadingAirtable(false);
    }
  };

  const handleSend = async () => {
    if (!numbers || !message) {
      alert('Please enter numbers and at least one message.');
      return;
    }
    setSending(true);
    
    // If we have airtable data, use it to update status later
    const numList = airtableNumbers.length > 0 
      ? airtableNumbers 
      : numbers.split('\n').filter(n => n.trim());

    await fetch('/api/broadcast', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        numbers: numList, 
        message, 
        message2, 
        media, 
        mediaType,
        delay: parseInt(delay),
        batchSize: parseInt(batchSize),
        batchDelay: parseInt(batchDelay)
      })
    });
    setSending(false);
    alert('Broadcast started in background!');
  };

  const downloadReport = () => {
    if (!broadcastStatus || broadcastStatus.logs.length === 0) return;
    
    const headers = ['Phone Number', 'Status', 'Error'];
    const rows = broadcastStatus.logs.map((log: any) => [
      `"${log.number}"`,
      log.status,
      log.error ? `"${log.error.replace(/"/g, '""')}"` : ''
    ]);
    
    // Add summary
    rows.push([]);
    rows.push(['Summary']);
    rows.push(['Total', broadcastStatus.total]);
    rows.push(['Sent', broadcastStatus.sent]);
    rows.push(['Failed', broadcastStatus.failed]);
    
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');
    
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `broadcast_report_${new Date().toISOString().replace(/[:.]/g, '-')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {broadcastStatus?.active && (
        <Card title="Broadcast in Progress" subtitle={`Sending to ${broadcastStatus.total} numbers`}>
          <div className="space-y-4">
            <div className="flex justify-between text-sm mb-1">
              <span className="text-slate-600">Progress: {broadcastStatus.sent + broadcastStatus.failed} / {broadcastStatus.total}</span>
              <span className="font-bold text-growwell-green">{Math.round(((broadcastStatus.sent + broadcastStatus.failed) / broadcastStatus.total) * 100)}%</span>
            </div>
            <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
              <div 
                className="bg-growwell-green h-full transition-all duration-500" 
                style={{ width: `${((broadcastStatus.sent + broadcastStatus.failed) / broadcastStatus.total) * 100}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-4 text-center">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Sent</p>
                <p className="text-xl font-bold text-growwell-green">{broadcastStatus.sent}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Failed</p>
                <p className="text-xl font-bold text-red-500">{broadcastStatus.failed}</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
                <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Current</p>
                <p className="text-sm font-mono truncate">{broadcastStatus.currentNumber}</p>
              </div>
            </div>
            <Button 
              variant="outline" 
              className="w-full border-red-200 text-red-600 hover:bg-red-50"
              onClick={async () => {
                await fetch('/api/broadcast/stop', { method: 'POST' });
              }}
            >
              Stop Broadcast
            </Button>
          </div>
        </Card>
      )}

      {broadcastStatus && !broadcastStatus.active && broadcastStatus.logs.length > 0 && (
        <Card title="Last Broadcast Summary" subtitle={`Completed: ${broadcastStatus.sent} sent, ${broadcastStatus.failed} failed`}>
          <div className="max-h-40 overflow-y-auto space-y-2 mb-4">
            {broadcastStatus.logs.map((log: any, i: number) => (
              <div key={i} className="flex items-center justify-between text-xs p-2 bg-slate-50 rounded border border-slate-100">
                <span className="font-mono">{log.number}</span>
                <span className={cn(
                  "px-2 py-0.5 rounded font-bold uppercase",
                  log.status === 'sent' ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                )}>
                  {log.status}
                </span>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <Button 
              className="flex-1"
              onClick={downloadReport}
            >
              Download Report (CSV)
            </Button>
            <Button 
              variant="outline" 
              className="flex-1"
              onClick={() => setBroadcastStatus({ ...broadcastStatus, logs: [] })}
            >
              Clear History
            </Button>
          </div>
        </Card>
      )}

      <Card title="Bulk Messaging" subtitle="Send broadcasts to multiple numbers with anti-ban delay">
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button variant="outline" onClick={handleSaveSettings} loading={saving} className="text-xs h-8">
              Save as Default
            </Button>
          </div>
          <div className="flex justify-between items-end gap-4">
            <div className="flex-1">
              <label className="block text-sm font-medium text-slate-700 mb-1">Numbers (One per line)</label>
              <textarea 
                rows={4}
                placeholder="919876543210&#10;918877665544"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none font-mono text-sm"
                value={numbers}
                onChange={(e) => setNumbers(e.target.value)}
              />
            </div>
            <Button 
              variant="outline" 
              onClick={fetchAirtablePending} 
              loading={loadingAirtable}
              className="mb-1"
            >
              Import from Airtable
            </Button>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Delay per message (Sec)</label>
              <input 
                type="number"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={delay}
                onChange={(e) => setDelay(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Messages per batch</label>
              <input 
                type="number"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={batchSize}
                onChange={(e) => setBatchSize(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Delay between batches (Sec)</label>
              <input 
                type="number"
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={batchDelay}
                onChange={(e) => setBatchDelay(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Primary Message (or Caption)</label>
              <textarea 
                rows={4}
                placeholder="Hello! Check out our new collection..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Second Message (Optional)</label>
              <textarea 
                rows={4}
                placeholder="This message will be sent after the first one..."
                className="w-full px-4 py-2 rounded-lg border border-slate-200 outline-none"
                value={message2}
                onChange={(e) => setMessage2(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Attach Media (Image or PDF)</label>
            <div className="flex items-center gap-4 p-4 border-2 border-dashed border-slate-200 rounded-xl hover:border-growwell-green transition-colors cursor-pointer relative">
              <input 
                type="file" 
                accept="image/*,application/pdf"
                className="absolute inset-0 opacity-0 cursor-pointer"
                onChange={handleFileChange}
              />
              <div className="p-2 bg-slate-100 rounded-lg text-slate-500">
                <Plus size={24} />
              </div>
              <div>
                <p className="text-sm font-medium text-slate-900">
                  {media ? "File Selected" : "Click to upload media"}
                </p>
                <p className="text-xs text-slate-500">
                  {mediaType || "Supports JPG, PNG, PDF"}
                </p>
              </div>
              {media && (
                <button 
                  onClick={(e) => { e.preventDefault(); setMedia(null); setMediaType(null); }}
                  className="ml-auto p-2 text-red-500 hover:bg-red-50 rounded-lg"
                >
                  <Trash2 size={18} />
                </button>
              )}
            </div>
          </div>

          <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex gap-3 text-amber-800 text-sm">
            <Bell size={20} className="shrink-0" />
            <p>A random delay will be added between messages to protect your account from being flagged by WhatsApp.</p>
          </div>
          <Button className="w-full" onClick={handleSend} loading={sending}>
            <Send size={18} />
            Start Broadcast
          </Button>
        </div>
      </Card>
    </div>
  );
};

const CustomersView = ({ customers, onToggleAi, onRefresh }: { customers: Customer[], onToggleAi: (num: string, disabled: boolean) => void, onRefresh: () => void }) => {
  const [selectedCustomer, setSelectedCustomer] = useState<string | null>(null);
  const [history, setHistory] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  const fetchHistory = async (number: string) => {
    setLoadingHistory(true);
    setSelectedCustomer(number);
    try {
      const res = await fetch(`/api/customers/${encodeURIComponent(number)}/history`);
      if (!res.ok) throw new Error("Failed to fetch history");
      
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        throw new Error("Server returned non-JSON response");
      }

      setHistory(await res.json());
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Customers</h2>
          <p className="text-sm text-slate-500">Manage your WhatsApp interactions</p>
        </div>
        <Button variant="outline" onClick={onRefresh} className="gap-2">
          <RefreshCw size={16} />
          Refresh Messages
        </Button>
      </div>
      <Card title="Recent Conversations" subtitle="Manage AI automation for individual customers">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="text-slate-400 text-sm uppercase tracking-wider border-b border-slate-100">
                <th className="pb-4 font-medium">Customer Number</th>
                <th className="pb-4 font-medium">Last Message</th>
                <th className="pb-4 font-medium">AI Status</th>
                <th className="pb-4 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {customers.map((customer) => (
                <tr key={customer.customer_number} className="group hover:bg-slate-50 transition-colors">
                  <td className="py-4 font-medium text-slate-900">
                    {customer.customer_number}
                  </td>
                  <td className="py-4">
                    <div className="text-sm text-slate-600 max-w-xs truncate">{customer.last_message}</div>
                    <div className="text-[10px] text-slate-400">{new Date(customer.last_timestamp).toLocaleString()}</div>
                  </td>
                  <td className="py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-xs font-medium",
                      customer.ai_disabled ? "bg-slate-100 text-slate-500" : "bg-emerald-100 text-emerald-700"
                    )}>
                      {customer.ai_disabled ? "AI Paused" : "AI Active"}
                    </span>
                  </td>
                  <td className="py-4">
                    <div className="flex items-center gap-4">
                      <Button 
                        variant="outline" 
                        className="text-xs py-1 h-8"
                        onClick={() => fetchHistory(customer.customer_number)}
                      >
                        View Chat
                      </Button>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tight">AI</span>
                        <button 
                          onClick={() => onToggleAi(customer.customer_number, !customer.ai_disabled)}
                          className={cn(
                            "w-10 h-5 rounded-full transition-colors relative",
                            !customer.ai_disabled ? "bg-growwell-green" : "bg-slate-300"
                          )}
                        >
                          <div className={cn(
                            "absolute top-0.5 left-0.5 w-4 h-4 bg-white rounded-full transition-all",
                            !customer.ai_disabled ? "translate-x-5" : "translate-x-0"
                          )} />
                        </button>
                      </div>
                    </div>
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr>
                  <td colSpan={4} className="py-12 text-center text-slate-400">No conversations yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Chat History Modal */}
      <AnimatePresence>
        {selectedCustomer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm">
            <motion.div 
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-white rounded-3xl w-full max-w-2xl h-[80vh] flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                <div>
                  <h3 className="font-bold text-slate-900">Chat with {selectedCustomer}</h3>
                  <p className="text-xs text-slate-500">Full conversation history</p>
                </div>
                <button 
                  onClick={() => setSelectedCustomer(null)}
                  className="p-2 hover:bg-slate-200 rounded-full transition-colors"
                >
                  <XCircle size={24} className="text-slate-400" />
                </button>
              </div>
              
              <div className="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
                {loadingHistory ? (
                  <div className="flex items-center justify-center h-full">
                    <Loader2 className="animate-spin text-growwell-green" size={32} />
                  </div>
                ) : (
                  history.map((msg) => (
                    <div 
                      key={msg.id} 
                      className={cn(
                        "flex flex-col max-w-[80%]",
                        msg.role === 'user' ? "mr-auto" : "ml-auto items-end"
                      )}
                    >
                      <div className={cn(
                        "px-4 py-2 rounded-2xl text-sm shadow-sm",
                        msg.role === 'user' 
                          ? "bg-white text-slate-800 rounded-tl-none border border-slate-100" 
                          : "bg-growwell-green text-white rounded-tr-none"
                      )}>
                        {msg.content}
                      </div>
                      <span className="text-[10px] text-slate-400 mt-1 px-1">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  ))
                )}
                {history.length === 0 && !loadingHistory && (
                  <div className="text-center text-slate-400 py-12">No messages found</div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

// --- Main App ---

export default function App() {
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [status, setStatus] = useState('close');
  const [qr, setQr] = useState<string | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [heartbeat, setHeartbeat] = useState('');
  const [settings, setSettings] = useState<Setting[]>([]);
  const [rules, setRules] = useState<Rule[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [hasApiKey, setHasApiKey] = useState(true);
  const HARDCODED_KEY = "AIzaSyDzSSRjxmtmCjZiBdNYynoJ5E1XACUhzsA";

  useEffect(() => {
    const checkKey = async () => {
      const aistudio = (window as any).aistudio;
      if (aistudio) {
        const selected = await aistudio.hasSelectedApiKey();
        setHasApiKey(selected || !!HARDCODED_KEY);
      } else {
        setHasApiKey(!!HARDCODED_KEY);
      }
    };
    checkKey();
  }, []);

  const fetchData = async () => {
    try {
      const [sRes, bRes, stRes, cRes, rRes, statsRes] = await Promise.all([
        fetch('/api/settings'),
        fetch('/api/bookings'),
        fetch('/api/whatsapp/status'),
        fetch('/api/customers'),
        fetch('/api/rules'),
        fetch('/api/stats')
      ]);

      const responses = [sRes, bRes, stRes, cRes, rRes, statsRes];
      for (const res of responses) {
        if (!res.ok) {
          console.warn(`Fetch failed for ${res.url}: ${res.status}`);
          return;
        }
        const contentType = res.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          console.warn(`Non-JSON response from ${res.url}`);
          return;
        }
      }

      setSettings(await sRes.json());
      setBookings(await bRes.json());
      setCustomers(await cRes.json());
      setRules(await rRes.json());
      setStats(await statsRes.json());
      const st = await stRes.json();
      setStatus(st.status);
      setQr(st.qr);
      setLogs(st.logs || []);
      setHeartbeat(st.heartbeat || '');
    } catch (e) {
      console.error("Fetch error", e);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, []);

  const saveSetting = async (key: string, value: string) => {
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ key, value })
    });
    fetchData();
  };

  const addRule = async (keyword: string, response: string, context_name?: string, next_context?: string, media_url?: string, media_type?: string) => {
    await fetch('/api/rules', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword, response, context_name, next_context, media_url, media_type })
    });
    fetchData();
  };

  const deleteRule = async (id: number) => {
    await fetch(`/api/rules/${id}`, { method: 'DELETE' });
    fetchData();
  };

  const updateRule = async (id: number, keyword: string, response: string, context_name?: string, next_context?: string, media_url?: string, media_type?: string) => {
    await fetch(`/api/rules/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ keyword, response, context_name, next_context, media_url, media_type })
    });
    fetchData();
  };

  const reconnect = async () => {
    setStatus('connecting');
    try {
      await fetch('/api/whatsapp/reconnect', { method: 'POST' });
      // Poll for status more frequently immediately after reconnect
      let attempts = 0;
      const poll = setInterval(async () => {
        await fetchData();
        attempts++;
        if (attempts > 10) clearInterval(poll);
      }, 2000);
    } catch (e) {
      console.error("Reconnect failed", e);
    }
  };

  const logout = async () => {
    if (!confirm("Are you sure you want to logout? This will clear your WhatsApp session.")) return;
    setStatus('connecting');
    await fetch('/api/whatsapp/logout', { method: 'POST' });
    fetchData();
  };

  const resetConnection = async () => {
    if (!confirm("This will reset your WhatsApp connection and generate a new QR code. Continue?")) return;
    setStatus('connecting');
    await fetch('/api/whatsapp/reset', { method: 'POST' });
    fetchData();
  };

  const toggleCustomerAi = async (customer_number: string, disabled: boolean) => {
    await fetch('/api/customers/toggle-ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customer_number, disabled })
    });
    fetchData();
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar */}
      <aside className="w-72 bg-white border-r border-slate-200 flex flex-col p-6 space-y-8">
        <div className="flex items-center gap-3 px-2">
          <div className="w-10 h-10 bg-growwell-green rounded-xl flex items-center justify-center text-white shadow-lg shadow-growwell-green/30">
            <Zap size={24} fill="currentColor" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">GrowWell AI</h1>
            <p className="text-[10px] uppercase tracking-widest font-bold text-slate-400">E-commerce Growth</p>
          </div>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={LayoutDashboard} 
            label="Dashboard" 
            active={activeView === 'dashboard'} 
            onClick={() => setActiveView('dashboard')} 
          />
          <SidebarItem 
            icon={Users} 
            label="Customers" 
            active={activeView === 'customers'} 
            onClick={() => setActiveView('customers')} 
          />
          <SidebarItem 
            icon={MessageSquare} 
            label="Chatbot Rules" 
            active={activeView === 'rules'} 
            onClick={() => setActiveView('rules')} 
          />
          <SidebarItem 
            icon={QrCode} 
            label="WhatsApp" 
            active={activeView === 'whatsapp'} 
            onClick={() => setActiveView('whatsapp')} 
          />
          <SidebarItem 
            icon={Settings} 
            label="AI Configuration" 
            active={activeView === 'ai-config'} 
            onClick={() => setActiveView('ai-config')} 
          />
          <SidebarItem 
            icon={Send} 
            label="Bulk Broadcast" 
            active={activeView === 'broadcast'} 
            onClick={() => setActiveView('broadcast')} 
          />
          <SidebarItem 
            icon={Calendar} 
            label="Bookings" 
            active={activeView === 'bookings'} 
            onClick={() => setActiveView('bookings')} 
          />
        </nav>

        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100">
          <div className="flex items-center gap-3 mb-3">
            <div className={cn(
              "w-2 h-2 rounded-full animate-pulse",
              status === 'open' ? "bg-emerald-500" : "bg-red-500"
            )} />
            <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">
              {status === 'open' ? "System Online" : "System Offline"}
            </span>
          </div>
          <p className="text-[10px] text-slate-400 leading-relaxed">
            GrowWell AI is monitoring your WhatsApp messages in real-time.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto">
        <header className="h-20 bg-white/80 backdrop-blur-md border-b border-slate-200 px-8 flex items-center justify-between sticky top-0 z-10">
          <h2 className="text-lg font-semibold text-slate-900 capitalize">
            {activeView.replace('-', ' ')}
          </h2>
          <div className="flex items-center gap-4">
            <button className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-full transition-all relative">
              <Bell size={20} />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
            </button>
            <div className="h-8 w-px bg-slate-200 mx-2" />
            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-sm font-bold text-slate-900">Admin Panel</p>
                <p className="text-[10px] text-slate-400 font-medium">GrowWell Pro</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-500 font-bold">
                AD
              </div>
            </div>
          </div>
        </header>

        <div className="p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
            >
              {activeView === 'dashboard' && <DashboardView bookings={bookings} stats={stats} />}
              {activeView === 'customers' && <CustomersView customers={customers} onToggleAi={toggleCustomerAi} onRefresh={fetchData} />}
              {activeView === 'rules' && <RulesView rules={rules} onAdd={addRule} onDelete={deleteRule} onUpdate={updateRule} />}
              {activeView === 'whatsapp' && <WhatsAppView status={status} qr={qr} logs={logs} heartbeat={heartbeat} onReconnect={reconnect} onLogout={logout} onReset={resetConnection} />}
              {activeView === 'ai-config' && <AIConfigView settings={settings} onSave={saveSetting} hasApiKey={hasApiKey} setHasApiKey={setHasApiKey} />}
              {activeView === 'broadcast' && <BroadcastView settings={settings} onSave={saveSetting} />}
              {activeView === 'bookings' && (
                <Card title="All Bookings" subtitle="Manage appointments scheduled by AI">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="text-slate-400 text-sm uppercase tracking-wider border-b border-slate-100">
                          <th className="pb-4 font-medium">Customer</th>
                          <th className="pb-4 font-medium">Date & Time</th>
                          <th className="pb-4 font-medium">Summary</th>
                          <th className="pb-4 font-medium">Created At</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {bookings.map((booking) => (
                          <tr key={booking.id} className="group hover:bg-slate-50 transition-colors">
                            <td className="py-4">
                              <div className="font-medium text-slate-900">{booking.customer_name}</div>
                              <div className="text-xs text-slate-500">{booking.customer_number}</div>
                            </td>
                            <td className="py-4">
                              <div className="text-slate-700">{booking.booking_date}</div>
                              <div className="text-xs text-slate-500">{booking.booking_time}</div>
                            </td>
                            <td className="py-4 text-sm text-slate-600">
                              {booking.summary}
                            </td>
                            <td className="py-4 text-xs text-slate-400">
                              {new Date(booking.created_at).toLocaleDateString()}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Card>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

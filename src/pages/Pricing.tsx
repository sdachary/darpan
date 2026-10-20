import React from 'react';
import { Check, Shield, AlertCircle, Info } from 'lucide-react';
import { apiFetch } from '../lib/apiClient';

const plans = [
  {
    name: 'Free',
    price: '0',
    description: 'Perfect for testing the waters.',
    features: [
      '1 Social Media Audit',
      'Basic Content Strategy',
      'Standard Grid Preview',
      'Community Support',
    ],
    buttonText: 'Current Plan',
    current: true,
  },
  {
    name: 'Pro',
    price: '29',
    description: 'For serious creators and brands.',
    features: [
      'Unlimited AI Audits',
      'Full 30-Day Strategy',
      'Advanced Grid Planner',
      'Brand Kit Generator',
      'PDF Report Downloads',
      'Priority AI Processing',
    ],
    buttonText: 'Upgrade to Pro',
    current: false,
    popular: true,
  },
];

export default function Pricing() {
  const [status, setStatus] = React.useState<{ type: 'error' | 'info'; text: string } | null>(null);

  const handleUpgrade = async (planName: string) => {
    if (planName === 'Free') return;

    setStatus(null);
    try {
      const data = await apiFetch('/api/v1/create-checkout-session', {
        method: 'POST',
        body: JSON.stringify({ priceId: 'price_mock_' + planName.toLowerCase() }),
      });
      if (data.url) {
        window.location.assign(data.url);
      } else {
        setStatus({ type: 'info', text: 'Checkout is not configured in this environment.' });
      }
    } catch (error) {
      console.error('Checkout failed:', error);
      setStatus({ type: 'error', text: "We couldn't start checkout. Please try again." });
    }
  };

  return (
    <div className="space-y-12 py-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold text-slate-900">Simple, Transparent Pricing</h1>
        <p className="text-xl text-slate-500 max-w-2xl mx-auto">
          Choose the plan that's right for your growth journey. No hidden fees.
        </p>
      </div>

      {status && (
        <div
          role="status"
          className={`max-w-4xl mx-auto p-4 rounded-xl flex items-center gap-3 text-sm font-medium ${
            status.type === 'error'
              ? 'bg-rose-50 border border-rose-100 text-rose-700'
              : 'bg-slate-50 border border-slate-200 text-slate-600'
          }`}
        >
          {status.type === 'error' ? <AlertCircle size={18} /> : <Info size={18} />}
          {status.text}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl mx-auto">
        {plans.map((plan) => (
          <div
            key={plan.name}
            className={`relative flex flex-col bg-white p-8 rounded-3xl border transition-all duration-300 ${plan.popular ? 'border-amber-600 shadow-xl z-10' : 'border-slate-200 shadow-sm hover:shadow-md'}`}
          >
            {plan.popular && (
              <div className="absolute -top-4 left-1/2 -translate-x-1/2 bg-amber-600 text-white px-4 py-1 rounded-full text-xs font-bold uppercase tracking-widest">
                Most Popular
              </div>
            )}

            <div className="mb-8">
              <h3 className="text-xl font-bold text-slate-900">{plan.name}</h3>
              <div className="mt-4 flex items-baseline">
                <span className="text-4xl font-bold text-slate-900 tabular-nums">${plan.price}</span>
                <span className="ml-1 text-slate-500">/month</span>
              </div>
              <p className="mt-4 text-slate-500 text-sm">{plan.description}</p>
            </div>

            <ul className="space-y-4 mb-8">
              {plan.features.map((feature) => (
                <li key={feature} className="flex items-start gap-3 text-sm text-slate-600">
                  <div className="mt-0.5 w-5 h-5 bg-amber-50 text-amber-600 rounded-full flex items-center justify-center shrink-0">
                    <Check size={12} strokeWidth={3} />
                  </div>
                  {feature}
                </li>
              ))}
            </ul>

            <button
              onClick={() => handleUpgrade(plan.name)}
              className={`mt-auto w-full py-4 rounded-xl font-bold transition-all ${plan.current ? 'bg-slate-100 text-slate-400 cursor-default' : plan.popular ? 'bg-amber-600 text-white hover:bg-amber-700 active:scale-[0.98] shadow-lg shadow-amber-200' : 'bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98]'}`}
            >
              {plan.buttonText}
            </button>
          </div>
        ))}
      </div>

      <div className="bg-amber-50 p-8 rounded-3xl flex flex-col md:flex-row items-center justify-between gap-8 max-w-4xl mx-auto">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-amber-600 text-white rounded-2xl flex items-center justify-center">
            <Shield size={24} />
          </div>
          <div>
            <h4 className="font-bold text-slate-900">Secure Payments</h4>
            <p className="text-sm text-slate-500">All transactions are encrypted and processed via Stripe.</p>
          </div>
        </div>
        <p className="text-sm text-slate-500 md:text-right max-w-xs">
          Card details are handled by Stripe. We never see or store them.
        </p>
      </div>
    </div>
  );
}

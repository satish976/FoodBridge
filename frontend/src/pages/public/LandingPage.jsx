import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  HeartHandshake,
  Leaf,
  PackageCheck,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Utensils,
} from 'lucide-react';
import Navbar from '../../components/layout/Navbar';
import { dashboardApi } from '../../services/endpoints';
import { useAuth } from '../../context/AuthContext';

export default function LandingPage() {
  const { isAuthenticated, user } = useAuth();
  const [impact, setImpact] = useState(null);
  const [impactLoading, setImpactLoading] = useState(true);

  useEffect(() => {
    let active = true;
    dashboardApi
      .publicImpact()
      .then((res) => {
        if (active) setImpact(res.data?.data || null);
      })
      .catch(() => {
        if (active) setImpact(null);
      })
      .finally(() => {
        if (active) setImpactLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const donateTarget =
    isAuthenticated && user?.role === 'donor' ? '/donor/add-donation' : '/register?role=donor';
  const findTarget =
    isAuthenticated && user?.role === 'ngo' ? '/ngo/explore' : '/register?role=ngo';

  const impactCards = [
    {
      label: 'Total Food Donations',
      value: impactLoading ? '...' : impact ? impact.totalDonations : '0',
      icon: PackageCheck,
      accent: 'text-[#166534] bg-emerald-50',
    },
    {
      label: 'Meals Redistributed',
      value: impactLoading ? '...' : impact ? impact.mealsRedistributed : '0',
      icon: Utensils,
      accent: 'text-[#F59E0B] bg-amber-50',
    },
    {
      label: 'Registered Donors',
      value: impactLoading ? '...' : impact ? impact.registeredDonors : '0',
      icon: Building2,
      accent: 'text-[#16A34A] bg-emerald-50',
    },
    {
      label: 'Partner NGOs',
      value: impactLoading ? '...' : impact ? impact.partnerNgos : '0',
      icon: HeartHandshake,
      accent: 'text-[#166534] bg-emerald-50',
    },
  ];

  const steps = [
    {
      number: '01',
      title: 'Donate Surplus Food',
      description:
        'Restaurants, hotels, supermarkets, and caterers list safe surplus food with quantity, preparation time, expiry window, and pickup address.',
      icon: Utensils,
    },
    {
      number: '02',
      title: 'NGOs Discover and Request Food',
      description:
        'Verified NGOs search nearby listings, get smart location-based matches, and submit structured requests with beneficiary counts.',
      icon: Search,
    },
    {
      number: '03',
      title: 'Food Reaches People in Need',
      description:
        'Donors approve requests safely without over-allocation, and NGOs complete pickup using a one-time verification code.',
      icon: ClipboardCheck,
    },
  ];

  const benefits = [
    {
      title: 'Reduce Food Waste',
      description:
        'Time-sensitive expiry alerts and smart matching ensure surplus food is rescued before it spoils.',
      icon: Leaf,
    },
    {
      title: 'Support Local Communities',
      description:
        'Direct surplus food from kitchens and supermarkets straight to neighborhood shelters and community kitchens.',
      icon: Users,
    },
    {
      title: 'Connect Donors and NGOs',
      description:
        'Role-based dashboards, in-app notifications, and pickup verification make coordination fast and reliable.',
      icon: HeartHandshake,
    },
    {
      title: 'Track Donation Impact',
      description:
        'Every completed pickup updates real platform metrics so donors, NGOs, and admins can measure verified impact.',
      icon: TrendingUp,
    },
  ];

  return (
    <div id="home" className="min-h-screen bg-[#F8FAF7] text-[#1F2937]">
      <Navbar />

      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-gray-200/70 bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-14 sm:px-6 lg:grid-cols-12 lg:px-8 lg:py-20">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-[#166534]">
              <ShieldCheck className="h-4 w-4" />
              <span>Connecting Surplus Food to Those Who Need It</span>
            </div>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#1F2937] sm:text-5xl">
              Good Food Deserves a <span className="text-[#166534]">Second Chance.</span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-gray-600 sm:text-lg">
              FoodBridge connects restaurants and food donors with NGOs to redistribute surplus food
              and create a meaningful impact in our communities.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link to={donateTarget} className="btn-primary px-6 py-3 text-base">
                <span>Donate Food</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to={findTarget} className="btn-secondary px-6 py-3 text-base">
                <span>Find Food Donations</span>
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                Zero-overlap quantity reservation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                Secure pickup verification codes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                Real-time expiry urgency alerts
              </span>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-emerald-100 bg-[#F8FAF7] p-6 shadow-soft">
              <div className="flex items-center justify-between border-b border-emerald-100 pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#166534]">
                    Redistribution Ecosystem
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-[#1F2937]">
                    Live Platform Workflow
                  </p>
                </div>
                <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-[#166534]">
                  Active Network
                </span>
              </div>

              {/* Clean custom vector food redistribution illustration */}
              <div className="my-5 rounded-xl bg-white p-5 shadow-card">
                <svg
                  viewBox="0 0 380 180"
                  className="h-auto w-full"
                  role="img"
                  aria-label="Illustration showing surplus food donors connecting with NGOs and communities"
                >
                  <rect width="380" height="180" rx="14" fill="#F8FAF7" />
                  {/* Donor node */}
                  <rect x="20" y="38" width="96" height="104" rx="12" fill="#FFFFFF" stroke="#D1FAE5" strokeWidth="2" />
                  <circle cx="68" cy="72" r="20" fill="#DCFCE7" />
                  <path d="M58 76h20M62 66v10M74 66v10" stroke="#166534" strokeWidth="2.5" strokeLinecap="round" />
                  <text x="68" y="112" textAnchor="middle" fill="#1F2937" fontSize="11" fontWeight="700">Donors</text>
                  <text x="68" y="126" textAnchor="middle" fill="#6B7280" fontSize="9">Surplus Food</text>

                  {/* Connector 1 */}
                  <path d="M122 90h38" stroke="#16A34A" strokeWidth="2.5" strokeDasharray="4 4" />
                  <polygon points="158,85 166,90 158,95" fill="#16A34A" />

                  {/* FoodBridge Hub */}
                  <rect x="168" y="30" width="92" height="120" rx="14" fill="#166534" />
                  <circle cx="214" cy="72" r="20" fill="#16A34A" />
                  <path d="M206 72l5 5 11-11" stroke="#FFFFFF" strokeWidth="2.8" fill="none" strokeLinecap="round" strokeLinejoin="round" />
                  <text x="214" y="112" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="700">FoodBridge</text>
                  <text x="214" y="128" textAnchor="middle" fill="#DCFCE7" fontSize="9">Match & Verify</text>

                  {/* Connector 2 */}
                  <path d="M266 90h38" stroke="#F59E0B" strokeWidth="2.5" strokeDasharray="4 4" />
                  <polygon points="302,85 310,90 302,95" fill="#F59E0B" />

                  {/* NGO node */}
                  <rect x="312" y="38" width="52" height="104" rx="12" fill="#FFFFFF" stroke="#FDE68A" strokeWidth="2" />
                  <circle cx="338" cy="72" r="16" fill="#FEF3C7" />
                  <path d="M331 74c0-4 7-4 7 0 0-4 7-4 7 0 0 5-7 9-7 9s-7-4-7-9z" fill="#F59E0B" />
                  <text x="338" y="112" textAnchor="middle" fill="#1F2937" fontSize="10" fontWeight="700">NGOs</text>
                  <text x="338" y="126" textAnchor="middle" fill="#6B7280" fontSize="8">Impact</text>
                </svg>
              </div>

              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="rounded-xl bg-white p-3 shadow-card">
                  <p className="text-xs text-gray-500">Completed Pickups</p>
                  <p className="mt-1 text-xl font-bold text-[#166534]">
                    {impactLoading ? '...' : impact?.completedPickups ?? 0}
                  </p>
                </div>
                <div className="rounded-xl bg-white p-3 shadow-card">
                  <p className="text-xs text-gray-500">Beneficiaries Served</p>
                  <p className="mt-1 text-xl font-bold text-[#F59E0B]">
                    {impactLoading ? '...' : impact?.totalBeneficiariesServed ?? 0}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* IMPACT STATISTICS */}
      <section id="impact" className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              Verified Impact Tracker
            </p>
            <h2 className="mt-1 text-2xl font-bold text-[#1F2937] sm:text-3xl">
              Real-Time Redistribution Metrics
            </h2>
          </div>
          <p className="text-sm text-gray-500">
            Live counts aggregated directly from completed platform records
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {impactCards.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="card p-6 transition hover:shadow-soft">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-gray-500">{item.label}</span>
                  <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.accent}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                </div>
                <p className="mt-4 text-3xl font-extrabold text-[#1F2937]">{item.value}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="how-it-works" className="border-y border-gray-200/70 bg-white py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
              How It Works
            </p>
            <h2 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">
              Three Simple Steps to Rescue Surplus Food
            </h2>
            <p className="mt-3 text-sm text-gray-600 sm:text-base">
              Built for operational clarity, speed, and accountability from listing to pickup.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.number} className="card relative p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 text-[#166534]">
                      <Icon className="h-6 w-6" />
                    </div>
                    <span className="text-2xl font-extrabold text-emerald-100">{step.number}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-bold text-[#1F2937]">{step.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* WHY FOODBRIDGE */}
      <section id="about-us" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-bold uppercase tracking-wider text-[#16A34A]">
            Why FoodBridge?
          </p>
          <h2 className="mt-2 text-2xl font-bold text-[#1F2937] sm:text-3xl">
            Designed for Safe, Transparent Food Redistribution
          </h2>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map((benefit) => {
            const Icon = benefit.icon;
            return (
              <div key={benefit.title} className="card p-6">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#166534] text-white">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-bold text-[#1F2937]">{benefit.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{benefit.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* CALL TO ACTION */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="rounded-2xl bg-[#166534] px-6 py-12 text-center text-white shadow-soft sm:px-12">
          <h2 className="text-2xl font-bold sm:text-3xl">Be Part of the Change.</h2>
          <p className="mx-auto mt-3 max-w-xl text-sm text-emerald-100 sm:text-base">
            Join restaurants, supermarkets, and verified NGOs working together to reduce food waste
            and serve local communities.
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 rounded-lg bg-[#F59E0B] px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-600"
            >
              <span>Create Free Account</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/50 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              <span>Sign In</span>
            </Link>
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <footer className="border-t border-gray-200 bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#166534] text-white">
                <Leaf className="h-4 w-4" />
              </div>
              <span className="text-lg font-bold text-[#166534]">FoodBridge</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-gray-600">
              FoodBridge is a smart food donation and redistribution platform connecting surplus food
              donors with verified NGOs through transparent tracking, expiry urgency alerts, and
              secure pickup verification.
            </p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#1F2937]">Platform Features</h4>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li>
                <a href="#how-it-works" className="hover:text-[#166534]">
                  Surplus Food Listing
                </a>
              </li>
              <li>
                <a href="#impact" className="hover:text-[#166534]">
                  Impact Tracker
                </a>
              </li>
              <li>
                <Link to="/register?role=ngo" className="hover:text-[#166534]">
                  NGO Discovery & Matching
                </Link>
              </li>
              <li>
                <Link to="/register?role=donor" className="hover:text-[#166534]">
                  Donor Portal
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#1F2937]">Contact & Legal</h4>
            <ul className="mt-3 space-y-2 text-sm text-gray-600">
              <li>support@foodbridge.local</li>
              <li>Bengaluru, Karnataka, India</li>
              <li>
                <Link to="/admin/login" className="hover:text-[#166534]">
                  Admin Portal
                </Link>
              </li>
              <li>
                <Link to="/privacy-policy" className="hover:text-[#166534]">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-[#166534]">
                  Terms and Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="border-t border-gray-100 py-4 text-center text-xs text-gray-500">
          © {new Date().getFullYear()} FoodBridge. Connecting Surplus Food to Those Who Need It.
        </div>
      </footer>
    </div>
  );
}

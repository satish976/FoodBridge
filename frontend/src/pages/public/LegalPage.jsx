import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import Navbar from '../../components/layout/Navbar';

export default function LegalPage({ type = 'privacy' }) {
  const isPrivacy = type === 'privacy';
  return (
    <div className="min-h-screen bg-[#F8FAF7]">
      <Navbar />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-[#166534] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Home
        </Link>

        <div className="card p-8">
          <h1 className="text-2xl font-bold text-[#1F2937]">
            {isPrivacy ? 'Privacy Policy' : 'Terms and Conditions'}
          </h1>
          <p className="mt-2 text-xs text-gray-500">Last updated: December 2026</p>

          <div className="mt-6 space-y-4 text-sm leading-relaxed text-gray-600">
            {isPrivacy ? (
              <>
                <p>
                  FoodBridge collects only the account, organization, and donation details needed to
                  coordinate surplus food donations between Donors and verified NGOs.
                </p>
                <p>
                  Passwords are salted and hashed with bcryptjs before storage. Pickup verification
                  codes are hashed and encrypted and only shared with the authorized donor and
                  recipient NGO for an approved request.
                </p>
                <p>
                  Administrators maintain audit logs for account status changes and listing
                  moderation to protect platform integrity.
                </p>
              </>
            ) : (
              <>
                <p>
                  Donors using FoodBridge affirm that listed food items are safe, unspoiled, and
                  accurately represented with valid preparation and expiry timestamps.
                </p>
                <p>
                  NGOs agree to collect approved donations promptly within the expiry window and
                  verify collection using the issued pickup verification code.
                </p>
                <p>
                  FoodBridge administrators reserve the right to deactivate accounts or remove
                  listings that violate food safety or community guidelines.
                </p>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

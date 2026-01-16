'use client';

import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button'; // optional, inline styles

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-8 bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="text-center max-w-2xl mx-auto">
        <h1 className="text-5xl md:text-6xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent mb-8">
          Pensacola.Fit
        </h1>
        <p className="text-xl text-gray-600 mb-12 leading-relaxed">
          Your AI-powered fitness coach. Personalized workout and nutrition plans tailored just for you.
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link 
            href="/auth/signup"
            className="px-8 py-4 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-all duration-200 shadow-lg hover:shadow-xl text-lg"
          >
            Get Started
          </Link>
          <Link 
            href="/auth/login"
            className="px-8 py-4 border-2 border-gray-300 text-gray-800 font-semibold rounded-xl hover:bg-gray-50 transition-all duration-200 text-lg"
          >
            Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
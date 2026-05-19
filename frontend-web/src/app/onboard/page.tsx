'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

const profileSchema = z.object({
  age: z.coerce.number().int().min(18, 'Must be at least 18 years old'),
  weight: z.coerce.number().min(30, 'Weight must be at least 30kg'),
  height: z.coerce.number().min(100, 'Height must be at least 100cm'),
  goals: z.array(z.string()).min(1, 'Select at least one goal'),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
});

type Profile = z.infer<typeof profileSchema>;

const goalsOptions = [
  'Lose weight',
  'Gain muscle',
  'Build strength',
  'Improve endurance',
  'Get toned',
  'Improve flexibility',
];

export default function OnboardPage() {
  const { token, loading: authLoading } = useAuth();
  const router = useRouter();
  const [error, setError] = useState('');
  const [submitLoading, setSubmitLoading] = useState(false);

  const form = useForm<Profile>({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    resolver: zodResolver(profileSchema) as any,
    defaultValues: {
      goals: [],
    },
  });

  useEffect(() => {
    if (authLoading) return;
    if (!token) {
      router.replace('/auth/login');
    }
  }, [token, authLoading, router]);

  if (authLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  const onSubmit = async (data: Profile) => {
    setSubmitLoading(true);
    setError('');
    try {
      const response = await fetch('/api/users/onboard', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ profile: data }),
      });
      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || 'Onboarding failed');
      }
      router.push('/dashboard');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSubmitLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-8 bg-gradient-to-br from-green-50 to-emerald-100">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-2xl p-12 space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold bg-gradient-to-r from-green-600 to-emerald-600 bg-clip-text text-transparent mb-4">
            Complete your profile
          </h1>
          <p className="text-xl text-gray-600">Tell us about yourself to get personalized plans.</p>
        </div>
        <form onSubmit={form.handleSubmit(onSubmit)} className="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="space-y-6">
            <div>
              <label htmlFor="age" className="block text-sm font-semibold text-gray-700 mb-2">
                Age
              </label>
              <input
                id="age"
                type="number"
                {...form.register('age', { valueAsNumber: true })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {form.formState.errors.age && <p className="mt-1 text-sm text-red-600">{form.formState.errors.age.message}</p>}
            </div>
            <div>
              <label htmlFor="weight" className="block text-sm font-semibold text-gray-700 mb-2">
                Weight (kg)
              </label>
              <input
                id="weight"
                type="number"
                step="0.1"
                {...form.register('weight', { valueAsNumber: true })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {form.formState.errors.weight && <p className="mt-1 text-sm text-red-600">{form.formState.errors.weight.message}</p>}
            </div>
            <div>
              <label htmlFor="height" className="block text-sm font-semibold text-gray-700 mb-2">
                Height (cm)
              </label>
              <input
                id="height"
                type="number"
                step="0.1"
                {...form.register('height', { valueAsNumber: true })}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500"
              />
              {form.formState.errors.height && <p className="mt-1 text-sm text-red-600">{form.formState.errors.height.message}</p>}
            </div>
          </div>
          <div className="space-y-6">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-4">
                Fitness Level
              </label>
              <select
                {...form.register('level')}
                className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-green-500"
              >
                <option value="">Select your level</option>
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </select>
              {form.formState.errors.level && <p className="mt-1 text-sm text-red-600">{form.formState.errors.level.message}</p>}
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-4">
                Goals (select at least one)
              </label>
              <div className="space-y-2 max-h-40 overflow-y-auto p-2 border border-gray-200 rounded-xl">
                {goalsOptions.map((goal) => (
                  <label key={goal} className="flex items-center p-2 hover:bg-gray-50 rounded-lg cursor-pointer">
                    <input
                      type="checkbox"
                      value={goal}
                      {...form.register('goals')}
                      className="w-4 h-4 text-green-600 bg-gray-100 border-gray-300 rounded focus:ring-green-500"
                    />
                    <span className="ml-2 text-sm text-gray-700">{goal}</span>
                  </label>
                ))}
              </div>
              {form.formState.errors.goals && <p className="mt-1 text-sm text-red-600">{form.formState.errors.goals.message}</p>}
            </div>
          </div>
        </form>
        {error && <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">{error}</div>}
        <div className="flex gap-4 pt-4">
          <Link
            href="/dashboard"
            className="flex-1 text-center py-3 px-6 border border-gray-300 text-gray-700 font-semibold rounded-xl hover:bg-gray-50 transition"
          >
            Skip for now
          </Link>
          <button
            type="button"
            onClick={form.handleSubmit(onSubmit)}
            disabled={submitLoading}
            className="flex-1 bg-gradient-to-r from-green-500 to-emerald-500 text-white py-3 px-6 font-semibold rounded-xl hover:from-green-600 hover:to-emerald-600 focus:ring-2 focus:ring-green-500 transition shadow-lg hover:shadow-xl disabled:opacity-50"
          >
            {submitLoading ? 'Creating plans...' : 'Get My Plans'}
          </button>
        </div>
      </div>
    </div>
  );
}
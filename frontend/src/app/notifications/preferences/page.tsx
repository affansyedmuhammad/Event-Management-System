/**
 * Notification Preferences Page
 * Week 10 - Frontend Implementation
 * Allows users to manage their notification settings
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Save, Bell, Mail, Smartphone, Moon, Clock } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { Alert } from '@/components/ui/Alert';
import { useNotificationPreferences } from '@/hooks/notifications';

export default function NotificationPreferencesPage() {
  const router = useRouter();
  const { preferences, isLoading, error, updatePreferences } = useNotificationPreferences();
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  // Local state for form
  const [localPreferences, setLocalPreferences] = useState(preferences);

  // Update local state when preferences load
  if (preferences && !localPreferences) {
    setLocalPreferences(preferences);
  }

  const handleSave = async () => {
    if (!localPreferences) return;

    try {
      setIsSaving(true);
      setSaveSuccess(false);

      await updatePreferences({
        channels: localPreferences.channels,
        types: localPreferences.types,
        doNotDisturb: localPreferences.doNotDisturb,
        frequency: localPreferences.frequency,
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error('Failed to save preferences:', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error || !localPreferences) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Alert variant="error">
          <p>Failed to load notification preferences. Please try again later.</p>
        </Alert>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              aria-label="Go back"
            >
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Notification Preferences</h1>
              <p className="text-sm text-gray-600 mt-1">
                Manage how and when you receive notifications
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-4xl mx-auto px-4 py-8">
        {saveSuccess && (
          <Alert variant="success" className="mb-6">
            <p>Preferences saved successfully!</p>
          </Alert>
        )}

        {/* Notification Channels */}
        <section className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <Bell className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Notification Channels</h2>
          </div>

          <div className="space-y-4">
            {/* Email Notifications */}
            <div className="flex items-center justify-between py-3 border-b">
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">Email Notifications</p>
                  <p className="text-sm text-gray-600">Receive notifications via email</p>
                </div>
              </div>
              <Switch
                checked={localPreferences.channels.email}
                onCheckedChange={(checked) =>
                  setLocalPreferences({
                    ...localPreferences,
                    channels: { ...localPreferences.channels, email: checked },
                  })
                }
                aria-label="Toggle email notifications"
              />
            </div>

            {/* In-App Notifications */}
            <div className="flex items-center justify-between py-3 border-b">
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">In-App Notifications</p>
                  <p className="text-sm text-gray-600">
                    See notifications in the notification bell
                  </p>
                </div>
              </div>
              <Switch
                checked={localPreferences.channels.inApp}
                onCheckedChange={(checked) =>
                  setLocalPreferences({
                    ...localPreferences,
                    channels: { ...localPreferences.channels, inApp: checked },
                  })
                }
                aria-label="Toggle in-app notifications"
              />
            </div>

            {/* SMS Notifications */}
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <Smartphone className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="font-medium text-gray-900">SMS Notifications</p>
                  <p className="text-sm text-gray-600">
                    Receive important notifications via SMS (coming soon)
                  </p>
                </div>
              </div>
              <Switch
                checked={localPreferences.channels.sms}
                onCheckedChange={(checked) =>
                  setLocalPreferences({
                    ...localPreferences,
                    channels: { ...localPreferences.channels, sms: checked },
                  })
                }
                disabled
                aria-label="Toggle SMS notifications"
              />
            </div>
          </div>
        </section>

        {/* Notification Types */}
        <section className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Notification Types</h2>

          <div className="space-y-4">
            <NotificationTypeToggle
              label="Registration Confirmations"
              description="When you register for an event"
              checked={localPreferences.types.registrations}
              onChange={(checked) =>
                setLocalPreferences({
                  ...localPreferences,
                  types: { ...localPreferences.types, registrations: checked },
                })
              }
            />

            <NotificationTypeToggle
              label="Waitlist Updates"
              description="When you're added to or promoted from a waitlist"
              checked={localPreferences.types.waitlist}
              onChange={(checked) =>
                setLocalPreferences({
                  ...localPreferences,
                  types: { ...localPreferences.types, waitlist: checked },
                })
              }
            />

            <NotificationTypeToggle
              label="Event Reminders"
              description="Reminders before events you're registered for"
              checked={localPreferences.types.reminders}
              onChange={(checked) =>
                setLocalPreferences({
                  ...localPreferences,
                  types: { ...localPreferences.types, reminders: checked },
                })
              }
            />

            <NotificationTypeToggle
              label="Event Updates"
              description="When events you're registered for are updated"
              checked={localPreferences.types.eventUpdates}
              onChange={(checked) =>
                setLocalPreferences({
                  ...localPreferences,
                  types: { ...localPreferences.types, eventUpdates: checked },
                })
              }
            />

            <NotificationTypeToggle
              label="Marketing & Recommendations"
              description="Event recommendations and promotional content"
              checked={localPreferences.types.marketing}
              onChange={(checked) =>
                setLocalPreferences({
                  ...localPreferences,
                  types: { ...localPreferences.types, marketing: checked },
                })
              }
            />
          </div>
        </section>

        {/* Do Not Disturb */}
        <section className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <div className="flex items-center gap-3 mb-6">
            <Moon className="h-5 w-5 text-blue-600" />
            <h2 className="text-lg font-semibold text-gray-900">Do Not Disturb</h2>
          </div>

          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium text-gray-900">Enable Do Not Disturb</p>
                <p className="text-sm text-gray-600">
                  Pause notifications during specified hours
                </p>
              </div>
              <Switch
                checked={localPreferences.doNotDisturb.enabled}
                onCheckedChange={(checked) =>
                  setLocalPreferences({
                    ...localPreferences,
                    doNotDisturb: { ...localPreferences.doNotDisturb, enabled: checked },
                  })
                }
                aria-label="Toggle do not disturb"
              />
            </div>

            {localPreferences.doNotDisturb.enabled && (
              <div className="flex items-center gap-4 pt-4">
                <Clock className="h-5 w-5 text-gray-400" />
                <div className="flex-1 text-sm text-gray-600">
                  <p>
                    Quiet hours: {localPreferences.doNotDisturb.startTime || '22:00'} -{' '}
                    {localPreferences.doNotDisturb.endTime || '08:00'}
                  </p>
                  <p className="text-xs mt-1">
                    Notifications will be held during these hours and delivered after
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Notification Frequency */}
        <section className="bg-white rounded-lg shadow-sm border p-6 mb-6">
          <h2 className="text-lg font-semibold text-gray-900 mb-6">Notification Frequency</h2>

          <div className="space-y-4">
            <div className="flex items-center justify-between py-3 border-b">
              <div>
                <p className="font-medium text-gray-900">Daily Digest</p>
                <p className="text-sm text-gray-600">
                  Group notifications into a daily summary email
                </p>
              </div>
              <Switch
                checked={localPreferences.frequency.digestEnabled}
                onCheckedChange={(checked) =>
                  setLocalPreferences({
                    ...localPreferences,
                    frequency: {
                      ...localPreferences.frequency,
                      digestEnabled: checked,
                      digestFrequency: checked ? 'DAILY' : '',
                    },
                  })
                }
                aria-label="Toggle daily digest"
              />
            </div>

            <div className="flex items-center justify-between py-3">
              <div>
                <p className="font-medium text-gray-900">Batch Notifications</p>
                <p className="text-sm text-gray-600">
                  Group similar notifications together (coming soon)
                </p>
              </div>
              <Switch
                checked={localPreferences.frequency.batchNotifications?.enabled || false}
                onCheckedChange={(checked) =>
                  setLocalPreferences({
                    ...localPreferences,
                    frequency: {
                      ...localPreferences.frequency,
                      batchNotifications: {
                        enabled: checked,
                        intervalMinutes: 60,
                      },
                    },
                  })
                }
                disabled
                aria-label="Toggle batch notifications"
              />
            </div>
          </div>
        </section>

        {/* Save Button */}
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isSaving}>
            <Save className="h-4 w-4 mr-2" />
            {isSaving ? 'Saving...' : 'Save Preferences'}
          </Button>
        </div>
      </div>
    </div>
  );
}

/**
 * Notification Type Toggle Component
 */
interface NotificationTypeToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function NotificationTypeToggle({
  label,
  description,
  checked,
  onChange,
}: NotificationTypeToggleProps) {
  return (
    <div className="flex items-center justify-between py-3 border-b last:border-0">
      <div>
        <p className="font-medium text-gray-900">{label}</p>
        <p className="text-sm text-gray-600">{description}</p>
      </div>
      <Switch checked={checked} onCheckedChange={onChange} aria-label={`Toggle ${label}`} />
    </div>
  );
}

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { ArrowLeft, User, Mail, Crown, CreditCard } from 'lucide-react';

const ProfilePage = ({ user, onLogout }) => {
  const navigate = useNavigate();

  const plans = {
    free: {
      name: 'Free',
      color: 'text-gray-600',
      features: ['5 проєктів', '20 шаблонів', '100 MB сховища']
    },
    pro: {
      name: 'Pro',
      color: 'text-purple-600',
      features: ['Необмежені проєкти', 'Необмежені шаблони', '10 GB сховища', 'AI генерація']
    },
    team: {
      name: 'Team',
      color: 'text-blue-600',
      features: ['Всі Pro можливості', 'Командна співпраця', '50 GB сховища', 'API доступ']
    }
  };

  const currentPlan = plans[user?.subscription_plan || 'free'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50" data-testid="profile-page">
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center space-x-4">
            <Button
              data-testid="back-to-dashboard-btn"
              variant="ghost"
              onClick={() => navigate('/dashboard')}
            >
              <ArrowLeft className="w-4 h-4 mr-2" />
              Назад до Dashboard
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 max-w-4xl">
        <h1 className="text-3xl font-bold mb-8">Профіль</h1>

        <div className="space-y-6">
          {/* User Info */}
          <Card data-testid="user-info-card">
            <CardHeader>
              <CardTitle className="flex items-center">
                <User className="w-5 h-5 mr-2" />
                Особиста інформація
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm text-gray-500">Ім'я</label>
                <p className="text-lg font-semibold" data-testid="user-name">{user?.name}</p>
              </div>
              <div>
                <label className="text-sm text-gray-500 flex items-center">
                  <Mail className="w-4 h-4 mr-1" />
                  Email
                </label>
                <p className="text-lg" data-testid="user-email">{user?.email}</p>
              </div>
            </CardContent>
          </Card>

          {/* Subscription */}
          <Card data-testid="subscription-card">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Crown className="w-5 h-5 mr-2" />
                Підписка
              </CardTitle>
              <CardDescription>Ваш поточний тарифний план</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className={`text-2xl font-bold ${currentPlan.color}`} data-testid="current-plan">
                    {currentPlan.name}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {currentPlan.features.map((feature, index) => (
                      <li key={index} className="text-sm text-gray-600">
                        ✓ {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-sm text-yellow-800 flex items-center">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Stripe інтеграція буде додана у наступній версії. Зараз всі користувачі мають Free план.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Налаштування акаунту</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button
                data-testid="logout-btn"
                variant="outline"
                onClick={() => {
                  onLogout();
                  navigate('/');
                }}
                className="w-full"
              >
                Вийти з акаунту
              </Button>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default ProfilePage;
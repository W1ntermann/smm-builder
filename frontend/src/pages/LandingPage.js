import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Sparkles, Image, Type, Wand2, Zap, Users } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const features = [
    {
      icon: <Image className="w-8 h-8" />,
      title: "Редактор Canvas",
      description: "Потужний редактор для створення візуального контенту"
    },
    {
      icon: <Type className="w-8 h-8" />,
      title: "AI Тексти",
      description: "Генеруйте заголовки та описи через GPT-5"
    },
    {
      icon: <Sparkles className="w-8 h-8" />,
      title: "AI Зображення",
      description: "Створюйте унікальні фони через Nano Banana"
    },
    {
      icon: <Wand2 className="w-8 h-8" />,
      title: "Шаблони",
      description: "Зберігайте та використовуйте власні шаблони"
    },
    {
      icon: <Zap className="w-8 h-8" />,
      title: "Швидкий експорт",
      description: "Експортуйте у форматах PNG, JPG, WEBP"
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Проєкти",
      description: "Організуйте роботу за проєктами та кампаніями"
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3" data-testid="logo-section">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                SMM Preview Creator
              </h1>
            </div>
            <Button 
              data-testid="header-login-btn"
              onClick={() => navigate('/auth')} 
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-6 py-2 rounded-full font-semibold transition-all"
            >
              Увійти
            </Button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20" data-testid="hero-section">
        <div className="max-w-4xl mx-auto text-center animate-fade-in">
          <h2 className="text-5xl md:text-6xl font-bold mb-6 leading-tight">
            Створюйте прев'ю <br />
            <span className="bg-gradient-to-r from-blue-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
              з силою AI
            </span>
          </h2>
          <p className="text-xl text-gray-600 mb-10 max-w-2xl mx-auto">
            Професійний інструмент для SMM-спеціалістів. Створюйте привабливі пости для соціальних мереж за лічені хвилини.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button 
              data-testid="hero-get-started-btn"
              onClick={() => navigate('/auth')} 
              size="lg"
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white px-8 py-6 text-lg rounded-full font-semibold shadow-xl hover:shadow-2xl transition-all transform hover:scale-105"
            >
              Почати безкоштовно
            </Button>
            <Button 
              data-testid="learn-more-btn"
              variant="outline"
              size="lg"
              onClick={() => document.getElementById('features').scrollIntoView({ behavior: 'smooth' })}
              className="px-8 py-6 text-lg rounded-full font-semibold border-2 border-purple-600 text-purple-600 hover:bg-purple-50 transition-all"
            >
              Дізнатись більше
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="container mx-auto px-4 py-20 bg-white/50" data-testid="features-section">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h3 className="text-4xl font-bold mb-4">Все, що потрібно для SMM</h3>
            <p className="text-lg text-gray-600">Потужні інструменти для вашого контенту</p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index} 
                className="card group cursor-pointer"
                data-testid={`feature-card-${index}`}
                style={{ animationDelay: `${index * 0.1}s` }}
              >
                <div className="w-16 h-16 bg-gradient-to-br from-blue-100 to-purple-100 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                  <div className="text-blue-600">{feature.icon}</div>
                </div>
                <h4 className="text-xl font-semibold mb-2">{feature.title}</h4>
                <p className="text-gray-600">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="container mx-auto px-4 py-20" data-testid="pricing-section">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-16">
            <h3 className="text-4xl font-bold mb-4">Прості тарифи</h3>
            <p className="text-lg text-gray-600">Оберіть план, який підходить вам</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            {/* Free Plan */}
            <div className="card" data-testid="plan-free">
              <div className="text-center mb-6">
                <h4 className="text-2xl font-bold mb-2">Free</h4>
                <div className="text-4xl font-bold mb-2">$0<span className="text-lg text-gray-500">/місяць</span></div>
                <p className="text-gray-600">Для початківців</p>
              </div>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> 5 проєктів
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> 20 шаблонів
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> 100 MB сховища
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> AI генерація (обмежено)
                </li>
              </ul>
              <Button 
                data-testid="btn-start-free"
                onClick={() => navigate('/auth')} 
                variant="outline" 
                className="w-full"
              >
                Почати
              </Button>
            </div>

            {/* Pro Plan */}
            <div className="card border-2 border-purple-500 relative" data-testid="plan-pro">
              <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 bg-gradient-to-r from-blue-500 to-purple-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                Популярно
              </div>
              <div className="text-center mb-6">
                <h4 className="text-2xl font-bold mb-2">Pro</h4>
                <div className="text-4xl font-bold mb-2">$19<span className="text-lg text-gray-500">/місяць</span></div>
                <p className="text-gray-600">Для професіоналів</p>
              </div>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Необмежені проєкти
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Необмежені шаблони
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> 10 GB сховища
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Необмежена AI генерація
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Пріоритетна підтримка
                </li>
              </ul>
              <Button 
                data-testid="btn-start-pro"
                onClick={() => navigate('/auth')} 
                className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
              >
                Почати Pro
              </Button>
            </div>

            {/* Team Plan */}
            <div className="card" data-testid="plan-team">
              <div className="text-center mb-6">
                <h4 className="text-2xl font-bold mb-2">Team</h4>
                <div className="text-4xl font-bold mb-2">$49<span className="text-lg text-gray-500">/місяць</span></div>
                <p className="text-gray-600">Для команд</p>
              </div>
              <ul className="space-y-3 mb-6">
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Всі Pro можливості
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Командна співпраця
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> 50 GB сховища
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> Управління правами
                </li>
                <li className="flex items-center text-gray-600">
                  <span className="mr-2">✔️</span> API доступ
                </li>
              </ul>
              <Button 
                data-testid="btn-start-team"
                onClick={() => navigate('/auth')} 
                variant="outline" 
                className="w-full"
              >
                Почати Team
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="container mx-auto px-4 py-20" data-testid="cta-section">
        <div className="max-w-4xl mx-auto text-center bg-gradient-to-r from-blue-500 to-purple-600 rounded-3xl p-12 text-white">
          <h3 className="text-4xl font-bold mb-4">Готові почати?</h3>
          <p className="text-xl mb-8 opacity-90">
            Приєднуйтесь до тисяч SMM-спеціалістів, які вже використовують SMM Preview Creator
          </p>
          <Button 
            data-testid="cta-get-started-btn"
            onClick={() => navigate('/auth')} 
            size="lg"
            className="bg-white text-purple-600 hover:bg-gray-100 px-8 py-6 text-lg rounded-full font-semibold shadow-xl transition-all transform hover:scale-105"
          >
            Почати зараз
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="container mx-auto px-4">
          <div className="text-center">
            <div className="flex items-center justify-center space-x-3 mb-4">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold">SMM Preview Creator</h1>
            </div>
            <p className="text-gray-400">&copy; 2025 SMM Preview Creator. Всі права захищені.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default LandingPage;
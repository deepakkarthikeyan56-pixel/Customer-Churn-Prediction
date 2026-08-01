import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Brain, Upload, BarChart3, Shield, Zap, FileText, ChevronRight, ArrowRight,
  BrainCircuit, Database, LineChart, Target, Users, Star, Github, Twitter, Linkedin, Mail,
  ChevronDown, TrendingDown, TrendingUp, Lock, PieChart, Activity } from 'lucide-react';

const features = [
  { icon: BrainCircuit, title: 'AI Prediction', desc: 'Advanced machine learning algorithms predict customer churn with high accuracy.' },
  { icon: Database, title: 'Dataset Upload', desc: 'Upload CSV and Excel datasets from Kaggle with drag-and-drop support.' },
  { icon: Activity, title: 'Model Training', desc: 'Train multiple ML models and compare performance metrics automatically.' },
  { icon: PieChart, title: 'Rich Analytics', desc: 'Beautiful charts and visualizations for churn distribution and model performance.' },
  { icon: FileText, title: 'Reports', desc: 'Generate downloadable PDF, Excel, and CSV reports with detailed insights.' },
  { icon: Lock, title: 'Secure Auth', desc: 'JWT-based authentication with secure session management and data protection.' },
];

const steps = [
  { num: '01', title: 'Upload Dataset', desc: 'Upload your Kaggle dataset in CSV or Excel format.', icon: Upload },
  { num: '02', title: 'Train Model', desc: 'Select algorithms and train models with automatic preprocessing.', icon: Brain },
  { num: '03', title: 'Get Predictions', desc: 'Enter customer data and get instant churn predictions.', icon: Target },
  { num: '04', title: 'Take Action', desc: 'Analyze results and take proactive retention measures.', icon: TrendingUp },
];

const testimonials = [
  { name: 'Sarah Johnson', role: 'Data Scientist', rating: 5, text: 'This platform made churn prediction incredibly accessible. The UI is beautiful and the models perform great!' },
  { name: 'Michael Chen', role: 'Business Analyst', rating: 5, text: 'We reduced customer churn by 23% using insights from this tool. The reports feature is fantastic.' },
  { name: 'Emily Rodriguez', role: 'ML Engineer', rating: 5, text: 'Clean code, great architecture, and excellent model comparison. Highly recommended for any data team.' },
];

const Landing = () => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div className="min-h-screen bg-background">
      {/* Navbar */}
      <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-white/90 dark:bg-gray-900/90 backdrop-blur-lg shadow-lg' : 'bg-transparent'}`}>
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center">
              <Brain className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-bold text-gradient">ChurnPredict AI</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <a href="#features" className="text-gray-600 dark:text-gray-300 hover:text-primary font-medium transition-colors">Features</a>
            <a href="#how-it-works" className="text-gray-600 dark:text-gray-300 hover:text-primary font-medium transition-colors">How It Works</a>
            <a href="#about" className="text-gray-600 dark:text-gray-300 hover:text-primary font-medium transition-colors">About</a>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="px-5 py-2.5 text-primary font-semibold hover:bg-primary/10 rounded-xl transition-all">Login</Link>
            <Link to="/register" className="btn-primary text-sm !px-5 !py-2.5">Get Started</Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="min-h-screen flex items-center bg-mesh relative overflow-hidden">
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-accent/10 rounded-full blur-3xl" />
        <div className="max-w-7xl mx-auto px-6 py-32 relative z-10">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div className="animate-fade-in">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-4 py-2 rounded-full text-sm font-semibold mb-6">
                <Zap className="w-4 h-4" /> AI-Powered Predictions
              </div>
              <h1 className="text-5xl lg:text-7xl font-extrabold mb-6 leading-tight">
                <span className="text-gradient">Predict Customer</span>
                <br />
                <span className="text-gray-900 dark:text-white">Churn Before It</span>
                <br />
                <span className="text-gray-900 dark:text-white">Happens</span>
              </h1>
              <p className="text-xl text-gray-600 dark:text-gray-400 mb-8 leading-relaxed max-w-lg">
                Leverage machine learning to identify at-risk customers and take proactive measures to retain them. Upload your data, train models, and get instant predictions.
              </p>
              <div className="flex flex-wrap gap-4">
                <Link to="/register" className="btn-primary text-lg !px-8 !py-4 flex items-center gap-2">
                  Start Free <ArrowRight className="w-5 h-5" />
                </Link>
                <a href="#features" className="btn-secondary text-lg !px-8 !py-4 flex items-center gap-2">
                  Learn More <ChevronDown className="w-5 h-5" />
                </a>
              </div>
              <div className="flex items-center gap-8 mt-10">
                <div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">95%+</p>
                  <p className="text-sm text-gray-500">Accuracy</p>
                </div>
                <div className="w-px h-12 bg-gray-200 dark:bg-gray-700" />
                <div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">6+</p>
                  <p className="text-sm text-gray-500">ML Algorithms</p>
                </div>
                <div className="w-px h-12 bg-gray-200 dark:bg-gray-700" />
                <div>
                  <p className="text-3xl font-bold text-gray-900 dark:text-white">100%</p>
                  <p className="text-sm text-gray-500">Free to Use</p>
                </div>
              </div>
            </div>
            <div className="hidden lg:flex justify-center animate-fade-in">
              <div className="relative">
                <div className="w-80 h-80 bg-gradient-to-br from-primary/20 to-accent/20 rounded-3xl flex items-center justify-center animate-glow">
                  <div className="w-64 h-64 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl flex items-center justify-center">
                    <BrainCircuit className="w-32 h-32 text-primary animate-pulse-slow" />
                  </div>
                </div>
                <div className="absolute -top-4 -right-4 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-3 animate-bounce-slow">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                      <TrendingUp className="w-4 h-4 text-green-600" />
                    </div>
                    <span className="text-sm font-semibold">92% Accuracy</span>
                  </div>
                </div>
                <div className="absolute -bottom-4 -left-4 bg-white dark:bg-gray-800 rounded-xl shadow-lg p-3 animate-bounce-slow" style={{ animationDelay: '1s' }}>
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                      <LineChart className="w-4 h-4 text-blue-600" />
                    </div>
                    <span className="text-sm font-semibold">Real-time Analysis</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-24 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">Powerful Features</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400 max-w-2xl mx-auto">Everything you need to predict and prevent customer churn</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            {features.map((f, i) => (
              <div key={i} className="card-hover group">
                <div className="w-14 h-14 bg-gradient-to-br from-primary to-accent rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform duration-300">
                  <f.icon className="w-7 h-7 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{f.title}</h3>
                <p className="text-gray-600 dark:text-gray-400">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">How It Works</h2>
            <p className="text-xl text-gray-600 dark:text-gray-400">Four simple steps to predict customer churn</p>
          </div>
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {steps.map((s, i) => (
              <div key={i} className="text-center relative">
                {i < 3 && <div className="hidden lg:block absolute top-12 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-primary to-accent" />}
                <div className="w-24 h-24 mx-auto mb-6 bg-white dark:bg-gray-800 rounded-2xl shadow-lg flex items-center justify-center relative z-10 border-2 border-primary/20">
                  <s.icon className="w-10 h-10 text-primary" />
                </div>
                <span className="text-sm font-bold text-primary">{s.num}</span>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mt-2 mb-2">{s.title}</h3>
                <p className="text-gray-600 dark:text-gray-400 text-sm">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* About / Churn Explanation */}
      <section id="about" className="py-24 bg-white dark:bg-gray-900">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid lg:grid-cols-2 gap-16 items-center">
            <div>
              <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-6">What is Customer Churn?</h2>
              <p className="text-lg text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                Customer churn occurs when customers stop doing business with a company. It's one of the most important metrics for subscription-based businesses, as retaining existing customers is significantly cheaper than acquiring new ones.
              </p>
              <p className="text-lg text-gray-600 dark:text-gray-400 mb-6 leading-relaxed">
                Our AI-powered system uses machine learning algorithms to analyze customer behavior patterns and predict which customers are likely to churn, enabling businesses to take proactive retention measures.
              </p>
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-red-50 dark:bg-red-900/20 rounded-xl p-4">
                  <TrendingDown className="w-8 h-8 text-red-500 mb-2" />
                  <p className="font-bold text-gray-900 dark:text-white">Churn Rate</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">Average 5-7% monthly</p>
                </div>
                <div className="bg-green-50 dark:bg-green-900/20 rounded-xl p-4">
                  <TrendingUp className="w-8 h-8 text-green-500 mb-2" />
                  <p className="font-bold text-gray-900 dark:text-white">Cost Savings</p>
                  <p className="text-sm text-gray-600 dark:text-gray-400">5x cheaper to retain</p>
                </div>
              </div>
            </div>
            <div className="bg-gradient-to-br from-primary/10 to-accent/10 rounded-3xl p-8">
              <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-6">Machine Learning Approach</h3>
              <div className="space-y-4">
                {['Logistic Regression', 'Random Forest', 'Decision Tree', 'Support Vector Machine', 'Gradient Boosting'].map((algo, i) => (
                  <div key={i} className="flex items-center gap-3 bg-white dark:bg-gray-800 rounded-xl p-3 shadow-sm">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
                      <span className="text-primary font-bold text-sm">{i + 1}</span>
                    </div>
                    <span className="font-medium text-gray-900 dark:text-white">{algo}</span>
                    <div className="ml-auto flex">
                      {[...Array(5)].map((_, j) => (
                        <Star key={j} className="w-3 h-3 text-yellow-400 fill-current" />
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-24 bg-background">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-bold text-gray-900 dark:text-white mb-4">What Users Say</h2>
          </div>
          <div className="grid md:grid-cols-3 gap-8">
            {testimonials.map((t, i) => (
              <div key={i} className="card-hover">
                <div className="flex gap-1 mb-4">
                  {[...Array(t.rating)].map((_, j) => (
                    <Star key={j} className="w-5 h-5 text-yellow-400 fill-current" />
                  ))}
                </div>
                <p className="text-gray-600 dark:text-gray-400 mb-4 italic">"{t.text}"</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-full flex items-center justify-center text-white font-bold">
                    {t.name[0]}
                  </div>
                  <div>
                    <p className="font-semibold text-gray-900 dark:text-white">{t.name}</p>
                    <p className="text-sm text-gray-500">{t.role}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-24 bg-gradient-to-br from-primary via-secondary to-accent">
        <div className="max-w-4xl mx-auto px-6 text-center">
          <h2 className="text-4xl font-bold text-white mb-6">Ready to Predict Customer Churn?</h2>
          <p className="text-xl text-white/80 mb-8">Get started for free. No credit card required.</p>
          <Link to="/register" className="inline-flex items-center gap-2 bg-white text-primary px-8 py-4 rounded-xl font-bold text-lg hover:bg-gray-100 transition-colors shadow-xl">
            Get Started Free <ArrowRight className="w-5 h-5" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-gray-400 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-12 mb-12">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-accent rounded-xl flex items-center justify-center">
                  <Brain className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-white">ChurnPredict AI</span>
              </div>
              <p className="text-sm">AI-powered customer churn prediction platform for modern businesses.</p>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="hover:text-white transition-colors">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-white transition-colors">How It Works</a></li>
                <li><a href="#about" className="hover:text-white transition-colors">About</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Support</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="hover:text-white transition-colors">Documentation</a></li>
                <li><a href="#" className="hover:text-white transition-colors">FAQ</a></li>
                <li><a href="#" className="hover:text-white transition-colors">Contact</a></li>
              </ul>
            </div>
            <div>
              <h4 className="font-bold text-white mb-4">Connect</h4>
              <div className="flex gap-3">
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center hover:bg-primary transition-colors"><Github className="w-5 h-5" /></a>
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center hover:bg-primary transition-colors"><Twitter className="w-5 h-5" /></a>
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center hover:bg-primary transition-colors"><Linkedin className="w-5 h-5" /></a>
                <a href="#" className="w-10 h-10 bg-gray-800 rounded-xl flex items-center justify-center hover:bg-primary transition-colors"><Mail className="w-5 h-5" /></a>
              </div>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-sm">
            <p>&copy; 2024 ChurnPredict AI. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;

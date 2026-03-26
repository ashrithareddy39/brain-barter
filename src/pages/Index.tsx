import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import AuthForm from "@/components/AuthForm";
import { Button } from "@/components/ui/button";
import { ArrowRight, Users, Zap, Award, BarChart3, BookOpen, Globe } from "lucide-react";
import { cn } from "@/lib/utils";

const features = [
  {
    title: "Skill Matching",
    description: "AI-powered algorithm matches you with others based on complementary skills.",
    icon: <Users className="h-6 w-6" />,
  },
  {
    title: "Personalized Experience",
    description: "Tailor your profile to showcase your abilities and what you want to learn.",
    icon: <Zap className="h-6 w-6" />,
  },
  {
    title: "Skill Recognition",
    description: "Earn badges and endorsements as you share your knowledge with others.",
    icon: <Award className="h-6 w-6" />,
  },
  {
    title: "Progress Tracking",
    description: "Track your learning journey and skill development over time.",
    icon: <BarChart3 className="h-6 w-6" />,
  },
  {
    title: "Curated Learning Paths",
    description: "Structured paths to guide you from beginner to expert in any field.",
    icon: <BookOpen className="h-6 w-6" />,
  },
  {
    title: "Global Community",
    description: "Connect with skilled peers from around the world in your domain.",
    icon: <Globe className="h-6 w-6" />,
  },
];

const Index = () => {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      const profileData = localStorage.getItem(`profile_${currentUser.uid}`);
      if (profileData) {
        navigate("/dashboard");
      } else {
        navigate("/profile");
      }
    }
  }, [currentUser, navigate]);

  return (
    <div className="flex flex-col min-h-screen overflow-hidden bg-brainbarter-white">
      {/* Header */}
      <header className="fixed top-0 w-full z-50 px-4 py-0 md:px-6 bg-white/95 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-7xl mx-auto flex items-center justify-between h-16">
          <div className="flex items-center gap-2 font-extrabold text-xl tracking-tight">
            <span className="text-brainbarter-sage">Brain</span>
            <span className="text-brainbarter-dark">Barter</span>
          </div>
          <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-gray-500">
            <a href="#features" className="hover:text-brainbarter-sage transition-colors">Features</a>
            <a href="#auth-section" className="hover:text-brainbarter-sage transition-colors">Get Started</a>
          </nav>
          <Button
            className="bg-brainbarter-sage hover:bg-brainbarter-mint text-white rounded-full px-5 text-sm font-semibold shadow-sm hidden md:flex"
            onClick={() => document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' })}
          >
            Join Free
          </Button>
        </div>
      </header>

      <main className="flex-grow">
        {/* Hero Section */}
        <section
          className="pt-28 pb-20 px-4 md:px-6 md:pt-36 md:pb-28 relative overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #1C2321 0%, #2A3632 50%, #84A59D 100%)",
          }}
        >
          {/* Decorative circles */}
          <div className="absolute top-[-80px] right-[-80px] w-96 h-96 rounded-full bg-brainbarter-sage/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-[-80px] left-[-80px] w-80 h-80 rounded-full bg-brainbarter-mint/10 blur-3xl pointer-events-none" />

          <div className="max-w-4xl mx-auto relative z-10 text-center">
            <div className="space-y-8 animate-slide-up">
              <div>
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-white/10 text-white/80 border border-white/20 mb-5">
                  <span className="w-2 h-2 rounded-full bg-brainbarter-mint animate-pulse" />
                  Skill Exchange Platform
                </span>
                <h1 className="text-4xl md:text-5xl lg:text-7xl font-extrabold leading-tight text-white mb-6">
                  Exchange{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
                    Skills
                  </span>
                  ,<br />
                  Grow{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-teal-200">
                    Together
                  </span>
                </h1>
                <p className="mt-5 text-lg md:text-xl text-white/70 max-w-2xl mx-auto leading-relaxed">
                  Brain Barter connects people who want to share knowledge and learn from each other through a structured, reciprocal skill-exchange system.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
                <Button
                  className="bg-white text-brainbarter-sage hover:bg-emerald-50 font-bold py-6 px-8 rounded-full text-base shadow-lg hover:shadow-xl transition-all"
                  onClick={() => document.getElementById('auth-section')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Get Started Free
                  <ArrowRight className="ml-2 h-5 w-5" />
                </Button>
                <Button
                  variant="ghost"
                  className="text-white border border-white/30 hover:bg-white/10 py-6 px-8 rounded-full text-base"
                  onClick={() => document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' })}
                >
                  Explore Features
                </Button>
              </div>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="py-20 px-4 md:px-6 bg-brainbarter-light">
          <div className="max-w-7xl mx-auto text-center">
            <span className="inline-block px-4 py-1.5 rounded-full text-xs font-semibold bg-brainbarter-sage/10 text-brainbarter-sage border border-brainbarter-sage/20 mb-4">
              Features
            </span>
            <h2 className="text-3xl md:text-4xl font-extrabold mb-4 text-brainbarter-dark">
              Everything you need to{" "}
              <span className="text-gradient">exchange skills</span>
            </h2>
            <p className="text-gray-500 max-w-2xl mx-auto mb-14 leading-relaxed">
              Brain Barter provides a seamless platform for connecting with others,
              sharing your expertise, and learning new skills from passionate individuals.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 text-left">
              {features.map((feature, i) => (
                <div
                  key={i}
                  className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
                >
                  <div className="w-12 h-12 rounded-xl bg-brainbarter-sage/10 flex items-center justify-center text-brainbarter-sage mb-4 group-hover:bg-brainbarter-sage group-hover:text-white transition-all duration-300">
                    {feature.icon}
                  </div>
                  <h3 className="font-bold text-brainbarter-dark text-lg mb-2">{feature.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{feature.description}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Auth Section */}
        <section id="auth-section" className="py-24 px-4 md:px-6 bg-white">
          <div className="max-w-7xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-3xl md:text-4xl font-extrabold text-brainbarter-dark">
                Join Brain Barter Today
              </h2>
              <p className="text-gray-500 mt-4 max-w-2xl mx-auto leading-relaxed">
                Create an account to start exchanging skills and connecting with mentors who can help you grow.
              </p>
            </div>

            <AuthForm />
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="py-12 px-4 md:px-6 bg-brainbarter-dark border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="md:col-span-1">
              <div className="flex items-center gap-2 font-extrabold text-xl mb-3">
                <span className="text-brainbarter-sage">Brain</span>
                <span className="text-white">Barter</span>
              </div>
              <p className="text-sm text-white/40 leading-relaxed">
                Exchange skills, grow together. The platform for reciprocal learning and mentorship.
              </p>
            </div>

            <div className="md:col-span-3 grid grid-cols-2 md:grid-cols-3 gap-8">
              {[
                {
                  title: "Platform",
                  links: ["Features", "Security", "Testimonials"],
                },
                {
                  title: "Resources",
                  links: ["Help Center", "Blog", "Guidelines"],
                },
                {
                  title: "Company",
                  links: ["About Us", "Privacy Policy", "Terms of Service"],
                },
              ].map((col) => (
                <div key={col.title}>
                  <h3 className="text-white text-sm font-semibold mb-4">{col.title}</h3>
                  <ul className="space-y-2">
                    {col.links.map((link) => (
                      <li key={link}>
                        <a href="#" className="text-white/40 text-sm hover:text-brainbarter-sage transition-colors">
                          {link}
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-white/10 flex flex-col md:flex-row justify-between items-center gap-4">
            <p className="text-xs text-white/30">
              © {new Date().getFullYear()} Brain Barter. All rights reserved.
            </p>
            <div className="flex items-center gap-4">
              {["Twitter", "Instagram", "LinkedIn"].map((name) => (
                <a key={name} href="#" className="text-white/30 hover:text-brainbarter-sage transition-colors text-xs">
                  {name}
                </a>
              ))}
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;

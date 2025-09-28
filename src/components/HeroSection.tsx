import { Button } from "@/components/ui/button";
import { ArrowRight, Calendar, Users, MessageCircle } from "lucide-react";
import heroImage from "@/assets/hero-students-new.jpg";
const HeroSection = () => {
  return <section className="relative min-h-screen pt-16 bg-gradient-hero overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-secondary/10 to-accent/20" />
      
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          
          {/* Content */}
          <div className="space-y-8">
            <div className="space-y-4">
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
                Il Network
                <span className="block bg-gradient-to-r from-accent to-yellow-300 bg-clip-text text-transparent">
                  Universitario
                </span>
                che Cercavi
              </h1>
              <p className="text-xl text-white/90 leading-relaxed max-w-lg">
                Connettiti con studenti, organizza eventi, trova tutor e scopri i migliori locali universitari. 
                Tutto in un'unica piattaforma.
              </p>
            </div>

            

            {/* Stats */}
            <div className="grid grid-cols-3 gap-6 pt-8">
              <div className="text-center">
                
                
              </div>
              <div className="text-center">
                
                
              </div>
              
            </div>
          </div>

          {/* Image */}
          <div className="relative">
            <div className="relative rounded-2xl overflow-hidden shadow-elegant" style={{ aspectRatio: '584/389' }}>
              <img 
                src={heroImage} 
                alt="Studenti universitari che collaborano" 
                className="w-full h-full object-cover"
                width="584"
                height="389"
                loading="eager"
                fetchPriority="high"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
            </div>
            
            {/* Floating Cards */}
            <div className="absolute -top-4 -left-4 bg-white rounded-xl p-4 shadow-card">
              <div className="flex items-center space-x-2">
                <Calendar className="w-5 h-5 text-primary" />
                <span className="text-sm font-medium">Nuovo Evento</span>
              </div>
            </div>
            
            <div className="absolute -bottom-4 -right-4 bg-white rounded-xl p-4 shadow-card">
              <div className="flex items-center space-x-2">
                <MessageCircle className="w-5 h-5 text-secondary" />
                <span className="text-sm font-medium">Chat di Gruppo</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>;
};
export default HeroSection;
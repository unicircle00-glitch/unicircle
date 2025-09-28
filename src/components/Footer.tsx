import { Users, Mail, Instagram, Twitter, Linkedin } from "lucide-react";
import { Link } from "react-router-dom";
const Footer = () => {
  return <footer className="bg-foreground text-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center space-x-2">
              <img src="/lovable-uploads/a40c4aa7-12f9-42e1-9af5-db464bfc8eb4.png" alt="UniCircle Logo" className="w-8 h-8 rounded-lg" />
              <span className="text-xl font-bold">UniCircle</span>
            </div>
            <p className="text-background/70 leading-relaxed">
              Il network universitario che connette studenti, ristoranti e tutor in un'unica piattaforma.
            </p>
            <div className="flex space-x-4">
              <a href="/instagram.html" target="_blank" rel="noopener external" aria-label="Instagram di UniCircle" className="text-background/60 hover:text-background transition-colors" title="Apri il profilo Instagram di UniCircle">
                
              </a>
              
              <a href="#" className="text-background/60 hover:text-background transition-colors">
                
              </a>
            </div>
          </div>

          {/* Per Studenti */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Per Studenti</h3>
            <ul className="space-y-2 text-background/70">
              <li><Link to="/eventi" className="hover:text-background transition-colors">Trova Eventi</Link></li>
              <li><Link to="/network" className="hover:text-background transition-colors">Network</Link></li>
              <li><Link to="/tutor" className="hover:text-background transition-colors">Tutor</Link></li>
              <li><Link to="/attivita-partner" className="hover:text-background transition-colors">Attività</Link></li>
            </ul>
          </div>

          {/* Per Aziende */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Per Aziende</h3>
            <ul className="space-y-2 text-background/70">
              <li><Link to="/guida-attivita" className="hover:text-background transition-colors">Guida attività</Link></li>
            </ul>
          </div>

          {/* Supporto */}
          <div className="space-y-4">
            <h3 className="font-semibold text-lg">Supporto</h3>
            <ul className="space-y-2 text-background/70">
              <li><Link to="/faq" className="hover:text-background transition-colors">Centro Assistenza</Link></li>
              <li><Link to="/feedback" className="hover:text-background transition-colors">Feedback</Link></li>
              <li><Link to="/termini-servizio" className="hover:text-background transition-colors">Termini di Servizio</Link></li>
              <li><Link to="/privacy-policy" className="hover:text-background transition-colors">Privacy Policy</Link></li>
            </ul>
          </div>
        </div>

        {/* Bottom */}
        <div className="border-t border-background/20 mt-12 pt-8 flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
          <p className="text-background/60 text-sm">
            © 2024 UniCircle. Tutti i diritti riservati.
          </p>
          <div className="flex items-center space-x-6 text-sm text-background/60">
            <span>Made with ❤️ for students</span>
          </div>
        </div>
      </div>
    </footer>;
};
export default Footer;
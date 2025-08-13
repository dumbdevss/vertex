
import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  Home, 
  Edit3, 
  Compass, 
  User, 
  Settings, 
  Wallet,
  Plus,
  Search,
  Heart,
  Bookmark
} from 'lucide-react';
import { NavLink, useLocation } from 'react-router-dom';
import { Separator } from '@/components/ui/separator';
import { Button } from '@/components/ui/button';

const sidebarItems = [
  { 
    title: 'Dashboard', 
    url: '/', 
    icon: Home,
    exact: true 
  },
  { 
    title: 'Editor', 
    url: '/editor', 
    icon: Edit3 
  },
  { 
    title: 'Explore', 
    url: '/explore', 
    icon: Compass 
  },
  { 
    title: 'My Earnings', 
    url: '/earnings', 
    icon: Wallet 
  },
];

const secondaryItems = [
  { 
    title: 'Favorites', 
    url: '/favorites', 
    icon: Heart 
  },
  { 
    title: 'Bookmarks', 
    url: '/bookmarks', 
    icon: Bookmark 
  },
  { 
    title: 'Settings', 
    url: '/settings', 
    icon: Settings 
  },
];

export function AppSidebar() {
  const [isHovered, setIsHovered] = useState(false);
  const location = useLocation();

  const isActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  return (
    <motion.aside
      className="fixed left-0 top-0 z-40 h-screen bg-sidebar border-r border-sidebar-border"
      initial={{ width: 64 }}
      animate={{ width: isHovered ? 280 : 64 }}
      transition={{ duration: 0.2, ease: 'easeInOut' }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex h-full flex-col">
        {/* Logo */}
        <div className="flex h-16 items-center justify-center px-4">
          <motion.div
            className="flex items-center gap-3"
            initial={false}
            animate={{ 
              justifyContent: isHovered ? 'flex-start' : 'center' 
            }}
          >
            <div className="w-8 h-8 rounded-lg bg-emerald-gradient flex items-center justify-center">
              <span className="text-white font-bold text-sm">V</span>
            </div>
            <motion.span
              className="font-bold text-lg gradient-text"
              initial={{ opacity: 0, width: 0 }}
              animate={{ 
                opacity: isHovered ? 1 : 0,
                width: isHovered ? 'auto' : 0
              }}
              transition={{ duration: 0.2 }}
            >
              Vertex
            </motion.span>
          </motion.div>
        </div>

        {/* Search - Only visible on hover */}
        {isHovered && (
          <motion.div
            className="px-4 mb-4"
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search projects..."
                className="w-full pl-10 pr-4 py-2 bg-background border border-border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              />
            </div>
          </motion.div>
        )}

        {/* Create New Button */}
        <div className="px-4 mb-4">
          {isHovered ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.1 }}
            >
              <Button 
                asChild
                className="w-full btn-gradient justify-start gap-3"
              >
                <NavLink to="/editor">
                  <Plus className="w-4 h-4" />
                  Create New
                </NavLink>
              </Button>
            </motion.div>
          ) : (
            <Button 
              asChild
              size="icon"
              className="w-8 h-8 btn-gradient"
            >
              <NavLink to="/editor">
                <Plus className="w-4 h-4" />
              </NavLink>
            </Button>
          )}
        </div>

        <Separator className="mx-4 mb-4" />

        {/* Main Navigation */}
        <nav className="flex-1 min-w-20 px-4">
          <ul className="space-y-2">
            {sidebarItems.map((item) => (
              <li key={item.url}>
                <NavLink
                  to={item.url}
                  className={({ isActive: linkActive }) => 
                    `sidebar-item  ${(linkActive && item.exact) || (isActive(item.url, item.exact)) ? 'active' : ''}`
                  }
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <motion.span
                    className="sidebar-label"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isHovered ? 1 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {item.title}
                  </motion.span>
                </NavLink>
              </li>
            ))}
          </ul>

          <Separator className="my-4" />

          <ul className="space-y-2">
            {secondaryItems.map((item) => (
              <li key={item.url}>
                <NavLink
                  to={item.url}
                  className={({ isActive: linkActive }) => 
                    `sidebar-item ${linkActive || isActive(item.url) ? 'active' : ''}`
                  }
                >
                  <item.icon className="w-5 h-5 flex-shrink-0" />
                  <motion.span
                    className="sidebar-label"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: isHovered ? 1 : 0 }}
                    transition={{ duration: 0.2 }}
                  >
                    {item.title}
                  </motion.span>
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </motion.aside>
  );
}

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../components/ui/dialog';
import { toast } from 'sonner';
import { Plus, FolderPlus, LogOut, User, Sparkles, Folder, FileText } from 'lucide-react';

const Dashboard = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newProjectName, setNewProjectName] = useState('');
  const [showNewProjectDialog, setShowNewProjectDialog] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [projectsRes, templatesRes] = await Promise.all([
        fetch(`${process.env.REACT_APP_BACKEND_URL}/api/projects`, { headers }),
        fetch(`${process.env.REACT_APP_BACKEND_URL}/api/templates`, { headers })
      ]);

      if (projectsRes.ok) {
        const projectsData = await projectsRes.json();
        setProjects(projectsData);
      }

      if (templatesRes.ok) {
        const templatesData = await templatesRes.json();
        setTemplates(templatesData);
      }
    } catch (error) {
      console.error('Load data error:', error);
      toast.error('Помилка завантаження даних');
    }
    setLoading(false);
  };

  const createProject = async () => {
    if (!newProjectName.trim()) {
      toast.error('Введіть назву проєкту');
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/projects`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ title: newProjectName, description: '' })
      });

      if (response.ok) {
        const newProject = await response.json();
        setProjects([...projects, newProject]);
        setNewProjectName('');
        setShowNewProjectDialog(false);
        toast.success('Проєкт створено!');
      }
    } catch (error) {
      console.error('Create project error:', error);
      toast.error('Помилка створення проєкту');
    }
  };

  const handleLogout = async () => {
    try {
      const token = localStorage.getItem('token');
      await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/auth/logout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      });
    } catch (error) {
      console.error('Logout error:', error);
    }
    onLogout();
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50" data-testid="dashboard-page">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-3" data-testid="dashboard-header">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center">
                <Sparkles className="w-6 h-6 text-white" />
              </div>
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                SMM Preview Creator
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button
                data-testid="profile-btn"
                variant="ghost"
                onClick={() => navigate('/profile')}
                className="flex items-center space-x-2"
              >
                <User className="w-5 h-5" />
                <span>{user?.name}</span>
              </Button>
              <Button
                data-testid="logout-btn"
                variant="outline"
                onClick={handleLogout}
                className="flex items-center space-x-2"
              >
                <LogOut className="w-5 h-5" />
                <span>Вийти</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Quick Actions */}
        <div className="mb-8 animate-fade-in">
          <div className="flex flex-col sm:flex-row gap-4">
            <Button
              data-testid="create-new-template-btn"
              onClick={() => navigate('/editor')}
              size="lg"
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white flex items-center justify-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Створити новий прев'ю</span>
            </Button>

            <Dialog open={showNewProjectDialog} onOpenChange={setShowNewProjectDialog}>
              <DialogTrigger asChild>
                <Button
                  data-testid="create-new-project-btn"
                  variant="outline"
                  size="lg"
                  className="flex items-center justify-center space-x-2"
                >
                  <FolderPlus className="w-5 h-5" />
                  <span>Новий проєкт</span>
                </Button>
              </DialogTrigger>
              <DialogContent data-testid="new-project-dialog">
                <DialogHeader>
                  <DialogTitle>Створити новий проєкт</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 mt-4">
                  <Input
                    data-testid="new-project-name-input"
                    placeholder="Назва проєкту"
                    value={newProjectName}
                    onChange={(e) => setNewProjectName(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && createProject()}
                  />
                  <Button
                    data-testid="create-project-submit-btn"
                    onClick={createProject}
                    className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                  >
                    Створити
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-20" data-testid="loading-indicator">
            <div className="text-center">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              <p className="mt-4 text-gray-600">Завантаження...</p>
            </div>
          </div>
        ) : (
          <>
            {/* Projects Section */}
            <section className="mb-12">
              <h2 className="text-2xl font-bold mb-6 flex items-center space-x-2">
                <Folder className="w-6 h-6 text-blue-600" />
                <span>Мої проєкти</span>
              </h2>
              {projects.length === 0 ? (
                <div className="text-center py-12 card" data-testid="no-projects-message">
                  <FolderPlus className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">У вас поки немає проєктів</p>
                  <p className="text-gray-400 mt-2">Створіть свій перший проєкт для організації роботи</p>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="projects-grid">
                  {projects.map((project) => (
                    <div
                      key={project.id}
                      data-testid={`project-card-${project.id}`}
                      onClick={() => navigate(`/project/${project.id}`)}
                      className="card cursor-pointer group"
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="w-12 h-12 bg-gradient-to-br from-blue-100 to-purple-100 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform">
                          <Folder className="w-6 h-6 text-blue-600" />
                        </div>
                      </div>
                      <h3 className="text-xl font-semibold mb-2">{project.title}</h3>
                      <p className="text-gray-500 text-sm">
                        {new Date(project.created_at).toLocaleDateString('uk-UA')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Templates Section */}
            <section>
              <h2 className="text-2xl font-bold mb-6 flex items-center space-x-2">
                <FileText className="w-6 h-6 text-purple-600" />
                <span>Останні шаблони</span>
              </h2>
              {templates.length === 0 ? (
                <div className="text-center py-12 card" data-testid="no-templates-message">
                  <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 text-lg">У вас поки немає шаблонів</p>
                  <p className="text-gray-400 mt-2">Створіть свій перший шаблон у редакторі</p>
                  <Button
                    data-testid="create-first-template-btn"
                    onClick={() => navigate('/editor')}
                    className="mt-4 bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
                  >
                    Створити шаблон
                  </Button>
                </div>
              ) : (
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6" data-testid="templates-grid">
                  {templates.slice(0, 8).map((template) => (
                    <div
                      key={template.id}
                      data-testid={`template-card-${template.id}`}
                      onClick={() => navigate(`/editor/${template.id}`)}
                      className="card cursor-pointer group"
                    >
                      <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg mb-3 flex items-center justify-center overflow-hidden">
                        {template.thumbnail_url ? (
                          <img src={template.thumbnail_url} alt={template.name} className="w-full h-full object-cover" />
                        ) : (
                          <FileText className="w-12 h-12 text-gray-400" />
                        )}
                      </div>
                      <h3 className="font-semibold truncate">{template.name}</h3>
                      <p className="text-gray-500 text-sm">
                        {new Date(template.created_at).toLocaleDateString('uk-UA')}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
};

export default Dashboard;

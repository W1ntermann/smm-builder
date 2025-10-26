import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/button';
import { toast } from 'sonner';
import { ArrowLeft, Plus, FileText, Trash2 } from 'lucide-react';

const ProjectView = ({ user, onLogout }) => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [project, setProject] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProject();
  }, [projectId]);

  const loadProject = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      const headers = { 'Authorization': `Bearer ${token}` };

      const [projectRes, templatesRes] = await Promise.all([
        fetch(`${process.env.REACT_APP_BACKEND_URL}/api/projects/${projectId}`, { headers }),
        fetch(`${process.env.REACT_APP_BACKEND_URL}/api/templates?project_id=${projectId}`, { headers })
      ]);

      if (projectRes.ok) {
        const projectData = await projectRes.json();
        setProject(projectData);
      }

      if (templatesRes.ok) {
        const templatesData = await templatesRes.json();
        setTemplates(templatesData);
      }
    } catch (error) {
      console.error('Load project error:', error);
      toast.error('Помилка завантаження проєкту');
    }
    setLoading(false);
  };

  const deleteProject = async () => {
    if (!window.confirm('Ви впевнені, що хочете видалити проєкт?')) return;

    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        toast.success('Проєкт видалено');
        navigate('/dashboard');
      }
    } catch (error) {
      console.error('Delete project error:', error);
      toast.error('Помилка видалення');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Завантаження...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50" data-testid="project-view-page">
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-100">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <Button
                data-testid="back-btn"
                variant="ghost"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Назад
              </Button>
              <h1 className="text-2xl font-bold">{project?.title}</h1>
            </div>
            <Button
              data-testid="delete-project-btn"
              variant="destructive"
              onClick={deleteProject}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              Видалити проєкт
            </Button>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-6">
          <Button
            data-testid="create-template-btn"
            onClick={() => navigate('/editor')}
            className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
          >
            <Plus className="w-4 h-4 mr-2" />
            Створити новий шаблон
          </Button>
        </div>

        {templates.length === 0 ? (
          <div className="text-center py-20 card" data-testid="no-templates">
            <FileText className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 text-lg">У цьому проєкті поки немає шаблонів</p>
            <Button
              data-testid="create-first-template-btn"
              onClick={() => navigate('/editor')}
              className="mt-4"
            >
              Створити перший шаблон
            </Button>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 lg:grid-cols-4 gap-6" data-testid="templates-grid">
            {templates.map((template) => (
              <div
                key={template.id}
                data-testid={`template-${template.id}`}
                onClick={() => navigate(`/editor/${template.id}`)}
                className="card cursor-pointer group"
              >
                <div className="aspect-square bg-gradient-to-br from-gray-100 to-gray-200 rounded-lg mb-3 flex items-center justify-center">
                  <FileText className="w-12 h-12 text-gray-400" />
                </div>
                <h3 className="font-semibold truncate">{template.name}</h3>
                <p className="text-gray-500 text-sm">
                  {new Date(template.created_at).toLocaleDateString('uk-UA')}
                </p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
};

export default ProjectView;
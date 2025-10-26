import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Stage, Layer, Rect, Text, Image as KonvaImage, Transformer } from 'react-konva';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../components/ui/dialog';
import { Slider } from '../components/ui/slider';
import { toast } from 'sonner';
import { ArrowLeft, Save, Download, Image, Type, Square, Wand2, Upload, Sparkles } from 'lucide-react';
import useImage from 'use-image';

const Editor = ({ user, onLogout }) => {
  const navigate = useNavigate();
  const { templateId } = useParams();
  const [canvasSize, setCanvasSize] = useState({ width: 1080, height: 1080 });
  const [elements, setElements] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [templateName, setTemplateName] = useState('Новий прев\'ю');
  const [showSaveDialog, setShowSaveDialog] = useState(false);
  const [showAIDialog, setShowAIDialog] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const stageRef = useRef(null);
  const transformerRef = useRef(null);

  useEffect(() => {
    if (templateId) {
      loadTemplate();
    }
  }, [templateId]);

  useEffect(() => {
    if (selectedId && transformerRef.current) {
      const selectedNode = stageRef.current.findOne(`#${selectedId}`);
      if (selectedNode) {
        transformerRef.current.nodes([selectedNode]);
        transformerRef.current.getLayer().batchDraw();
      }
    }
  }, [selectedId]);

  const loadTemplate = async () => {
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/templates/${templateId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (response.ok) {
        const template = await response.json();
        setTemplateName(template.name);
        if (template.canvas_data && template.canvas_data.elements) {
          setElements(template.canvas_data.elements);
        }
        if (template.canvas_data && template.canvas_data.size) {
          setCanvasSize(template.canvas_data.size);
        }
      }
    } catch (error) {
      console.error('Load template error:', error);
      toast.error('Помилка завантаження шаблону');
    }
  };

  const addText = () => {
    const newText = {
      id: `text-${Date.now()}`,
      type: 'text',
      x: 100,
      y: 100,
      text: 'Додайте текст',
      fontSize: 40,
      fontFamily: 'Space Grotesk',
      fill: '#000000',
      draggable: true
    };
    setElements([...elements, newText]);
  };

  const addRect = () => {
    const newRect = {
      id: `rect-${Date.now()}`,
      type: 'rect',
      x: 100,
      y: 100,
      width: 200,
      height: 200,
      fill: '#667eea',
      draggable: true
    };
    setElements([...elements, newRect]);
  };

  const handleUploadImage = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    try {
      const formData = new FormData();
      formData.append('file', file);

      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/media/upload`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` },
        body: formData
      });

      if (response.ok) {
        const data = await response.json();
        const imageUrl = `${process.env.REACT_APP_BACKEND_URL}${data.url}`;
        
        const newImage = {
          id: `image-${Date.now()}`,
          type: 'image',
          x: 100,
          y: 100,
          width: 300,
          height: 300,
          src: imageUrl,
          draggable: true
        };
        setElements([...elements, newImage]);
        toast.success('Зображення завантажено!');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error('Помилка завантаження зображення');
    }
  };

  const generateAIText = async () => {
    setAiLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/ai/generate-text`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt: aiPrompt,
          tone: 'professional',
          length: 'medium'
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.variants && data.variants.length > 0) {
          const newText = {
            id: `text-${Date.now()}`,
            type: 'text',
            x: 100,
            y: 100,
            text: data.variants[0],
            fontSize: 32,
            fontFamily: 'Inter',
            fill: '#000000',
            draggable: true,
            width: canvasSize.width - 200
          };
          setElements([...elements, newText]);
          setShowAIDialog(false);
          setAiPrompt('');
          toast.success('AI текст згенеровано!');
        }
      }
    } catch (error) {
      console.error('AI generation error:', error);
      toast.error('Помилка генерації тексту');
    }
    setAiLoading(false);
  };

  const generateAIImage = async () => {
    setAiLoading(true);
    try {
      const token = localStorage.getItem('token');
      const response = await fetch(`${process.env.REACT_APP_BACKEND_URL}/api/ai/generate-image`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          prompt: aiPrompt,
          width: 1024,
          height: 1024
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.status === 'success' && data.image_url) {
          const imageUrl = `${process.env.REACT_APP_BACKEND_URL}${data.image_url}`;
          const newImage = {
            id: `image-${Date.now()}`,
            type: 'image',
            x: 0,
            y: 0,
            width: canvasSize.width,
            height: canvasSize.height,
            src: imageUrl,
            draggable: true
          };
          setElements([newImage, ...elements]);
          setShowAIDialog(false);
          setAiPrompt('');
          toast.success('AI зображення згенеровано!');
        }
      }
    } catch (error) {
      console.error('AI image generation error:', error);
      toast.error('Помилка генерації зображення');
    }
    setAiLoading(false);
  };

  const saveTemplate = async () => {
    try {
      const token = localStorage.getItem('token');
      const canvasData = {
        elements: elements,
        size: canvasSize
      };

      const url = templateId 
        ? `${process.env.REACT_APP_BACKEND_URL}/api/templates/${templateId}`
        : `${process.env.REACT_APP_BACKEND_URL}/api/templates`;

      const method = templateId ? 'PATCH' : 'POST';

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          name: templateName,
          canvas_data: canvasData
        })
      });

      if (response.ok) {
        toast.success('Шаблон збережено!');
        setShowSaveDialog(false);
      }
    } catch (error) {
      console.error('Save error:', error);
      toast.error('Помилка збереження');
    }
  };

  const exportCanvas = () => {
    const uri = stageRef.current.toDataURL();
    const link = document.createElement('a');
    link.download = `${templateName}.png`;
    link.href = uri;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Експортовано!');
  };

  const updateElement = (id, newAttrs) => {
    setElements(elements.map(el => el.id === id ? { ...el, ...newAttrs } : el));
  };

  const deleteSelected = () => {
    if (selectedId) {
      setElements(elements.filter(el => el.id !== selectedId));
      setSelectedId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-green-50" data-testid="editor-page">
      {/* Header */}
      <header className="sticky top-0 z-50 glass-effect border-b border-gray-100">
        <div className="container mx-auto px-4 py-3">
          <div className="flex justify-between items-center">
            <div className="flex items-center space-x-4">
              <Button
                data-testid="back-to-dashboard-btn"
                variant="ghost"
                size="sm"
                onClick={() => navigate('/dashboard')}
              >
                <ArrowLeft className="w-4 h-4 mr-2" />
                Назад
              </Button>
              <Input
                data-testid="template-name-input"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
                className="w-64 font-semibold"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Button
                data-testid="save-template-btn"
                onClick={() => setShowSaveDialog(true)}
                variant="outline"
                size="sm"
              >
                <Save className="w-4 h-4 mr-2" />
                Зберегти
              </Button>
              <Button
                data-testid="export-canvas-btn"
                onClick={exportCanvas}
                size="sm"
                className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
              >
                <Download className="w-4 h-4 mr-2" />
                Експорт
              </Button>
            </div>
          </div>
        </div>
      </header>

      <div className="flex h-[calc(100vh-64px)]">
        {/* Toolbar */}
        <aside className="w-64 bg-white border-r border-gray-200 p-4 overflow-y-auto" data-testid="editor-toolbar">
          <div className="space-y-4">
            <div>
              <h3 className="font-semibold mb-3 flex items-center">
                <Sparkles className="w-4 h-4 mr-2 text-purple-600" />
                Елементи
              </h3>
              <div className="space-y-2">
                <Button
                  data-testid="add-text-btn"
                  onClick={addText}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                >
                  <Type className="w-4 h-4 mr-2" />
                  Додати текст
                </Button>
                <Button
                  data-testid="add-shape-btn"
                  onClick={addRect}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                >
                  <Square className="w-4 h-4 mr-2" />
                  Додати фігуру
                </Button>
                <Button
                  data-testid="upload-image-btn"
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                  onClick={() => document.getElementById('image-upload').click()}
                >
                  <Image className="w-4 h-4 mr-2" />
                  Завантажити фото
                </Button>
                <input
                  id="image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  className="hidden"
                />
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-3 flex items-center">
                <Wand2 className="w-4 h-4 mr-2 text-purple-600" />
                AI Генерація
              </h3>
              <div className="space-y-2">
                <Button
                  data-testid="ai-generate-text-btn"
                  onClick={() => setShowAIDialog(true)}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                >
                  <Sparkles className="w-4 h-4 mr-2" />
                  AI Текст
                </Button>
                <Button
                  data-testid="ai-generate-image-btn"
                  onClick={() => setShowAIDialog(true)}
                  variant="outline"
                  size="sm"
                  className="w-full justify-start"
                >
                  <Image className="w-4 h-4 mr-2" />
                  AI Зображення
                </Button>
              </div>
            </div>

            <div>
              <h3 className="font-semibold mb-3">Розмір Canvas</h3>
              <Select
                value={`${canvasSize.width}x${canvasSize.height}`}
                onValueChange={(value) => {
                  const [width, height] = value.split('x').map(Number);
                  setCanvasSize({ width, height });
                }}
              >
                <SelectTrigger data-testid="canvas-size-select">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1080x1080">1:1 (1080x1080)</SelectItem>
                  <SelectItem value="1080x1350">4:5 (1080x1350)</SelectItem>
                  <SelectItem value="1920x1080">16:9 (1920x1080)</SelectItem>
                  <SelectItem value="1080x1920">9:16 (1080x1920)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {selectedId && (
              <div>
                <h3 className="font-semibold mb-3">Властивості</h3>
                <Button
                  data-testid="delete-element-btn"
                  onClick={deleteSelected}
                  variant="destructive"
                  size="sm"
                  className="w-full"
                >
                  Видалити елемент
                </Button>
              </div>
            )}
          </div>
        </aside>

        {/* Canvas */}
        <main className="flex-1 flex items-center justify-center p-8 overflow-auto" data-testid="canvas-area">
          <Stage
            width={canvasSize.width}
            height={canvasSize.height}
            ref={stageRef}
            className="bg-white rounded-xl shadow-2xl"
            onMouseDown={(e) => {
              const clickedOnEmpty = e.target === e.target.getStage();
              if (clickedOnEmpty) {
                setSelectedId(null);
              }
            }}
          >
            <Layer>
              {/* Background */}
              <Rect
                x={0}
                y={0}
                width={canvasSize.width}
                height={canvasSize.height}
                fill="white"
              />
              
              {elements.map((element) => {
                if (element.type === 'rect') {
                  return (
                    <Rect
                      key={element.id}
                      id={element.id}
                      {...element}
                      onClick={() => setSelectedId(element.id)}
                      onTap={() => setSelectedId(element.id)}
                      onDragEnd={(e) => {
                        updateElement(element.id, {
                          x: e.target.x(),
                          y: e.target.y()
                        });
                      }}
                    />
                  );
                }
                if (element.type === 'text') {
                  return (
                    <Text
                      key={element.id}
                      id={element.id}
                      {...element}
                      onClick={() => setSelectedId(element.id)}
                      onTap={() => setSelectedId(element.id)}
                      onDragEnd={(e) => {
                        updateElement(element.id, {
                          x: e.target.x(),
                          y: e.target.y()
                        });
                      }}
                    />
                  );
                }
                if (element.type === 'image') {
                  return <ImageElement key={element.id} element={element} updateElement={updateElement} setSelectedId={setSelectedId} />;
                }
                return null;
              })}
              <Transformer ref={transformerRef} />
            </Layer>
          </Stage>
        </main>
      </div>

      {/* Save Dialog */}
      <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
        <DialogContent data-testid="save-dialog">
          <DialogHeader>
            <DialogTitle>Зберегти шаблон</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Назва шаблону</Label>
              <Input
                data-testid="save-template-name-input"
                value={templateName}
                onChange={(e) => setTemplateName(e.target.value)}
              />
            </div>
            <Button
              data-testid="save-template-confirm-btn"
              onClick={saveTemplate}
              className="w-full bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
            >
              Зберегти
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* AI Dialog */}
      <Dialog open={showAIDialog} onOpenChange={setShowAIDialog}>
        <DialogContent data-testid="ai-dialog">
          <DialogHeader>
            <DialogTitle>AI Генерація</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div>
              <Label>Опишіть, що потрібно згенерувати</Label>
              <Input
                data-testid="ai-prompt-input"
                placeholder="Наприклад: Зимова розпродаж, сучасний дизайн"
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
              />
            </div>
            <div className="flex space-x-2">
              <Button
                data-testid="ai-generate-text-confirm-btn"
                onClick={generateAIText}
                disabled={aiLoading || !aiPrompt}
                className="flex-1"
              >
                {aiLoading ? 'Генерація...' : 'Текст'}
              </Button>
              <Button
                data-testid="ai-generate-image-confirm-btn"
                onClick={generateAIImage}
                disabled={aiLoading || !aiPrompt}
                className="flex-1"
              >
                {aiLoading ? 'Генерація...' : 'Зображення'}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

const ImageElement = ({ element, updateElement, setSelectedId }) => {
  const [image] = useImage(element.src);
  
  return (
    <KonvaImage
      id={element.id}
      image={image}
      x={element.x}
      y={element.y}
      width={element.width}
      height={element.height}
      draggable={element.draggable}
      onClick={() => setSelectedId(element.id)}
      onTap={() => setSelectedId(element.id)}
      onDragEnd={(e) => {
        updateElement(element.id, {
          x: e.target.x(),
          y: e.target.y()
        });
      }}
    />
  );
};

export default Editor;
'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Calculator, TrendingUp, Plus, Trash2, Download, Upload, Save, FolderOpen, Database } from 'lucide-react';
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Line, LineChart, ComposedChart, Legend } from 'recharts';

interface DataPoint {
  x: number;
  y: number;
}

interface RegressionResult {
  slope: number;
  intercept: number;
  r2: number;
  equation: string;
}

interface RegressionProject {
  id: string;
  name: string;
  description?: string;
  dataPoints: DataPoint[];
  slope?: number;
  intercept?: number;
  r2?: number;
  equation?: string;
  createdAt: string;
  updatedAt: string;
}

export default function LinearRegressionApp() {
  const [dataPoints, setDataPoints] = useState<DataPoint[]>([
    { x: 1, y: 2 },
    { x: 2, y: 4 },
    { x: 3, y: 5 },
    { x: 4, y: 7 },
    { x: 5, y: 8 }
  ]);
  const [newX, setNewX] = useState<string>('');
  const [newY, setNewY] = useState<string>('');
  const [bulkData, setBulkData] = useState<string>('');
  const [result, setResult] = useState<RegressionResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [savedProjects, setSavedProjects] = useState<RegressionProject[]>([]);
  const [showProjects, setShowProjects] = useState<boolean>(false);
  const [projectName, setProjectName] = useState<string>('');
  const [projectDescription, setProjectDescription] = useState<string>('');
  const [isLoadingProjects, setIsLoadingProjects] = useState<boolean>(false);

  const calculateLinearRegression = async () => {
    if (dataPoints.length < 2) {
      alert('Minimal 2 data points diperlukan untuk linear regression');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/regression', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: dataPoints }),
      });

      if (response.ok) {
        const regressionResult = await response.json();
        setResult(regressionResult);
      } else {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Failed to calculate regression');
      }
    } catch (error) {
      console.error('Error:', error);
      alert(`Error: ${error instanceof Error ? error.message : 'Unknown error occurred'}`);
      // Fallback ke client-side calculation
      calculateClientSide();
    } finally {
      setIsLoading(false);
    }
  };

  const calculateClientSide = () => {
    const n = dataPoints.length;
    if (n < 2) return;

    const sumX = dataPoints.reduce((sum, point) => sum + point.x, 0);
    const sumY = dataPoints.reduce((sum, point) => sum + point.y, 0);
    const sumXY = dataPoints.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumX2 = dataPoints.reduce((sum, point) => sum + point.x * point.x, 0);
    const sumY2 = dataPoints.reduce((sum, point) => sum + point.y * point.y, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Calculate R-squared
    const meanY = sumY / n;
    const ssTotal = dataPoints.reduce((sum, point) => sum + Math.pow(point.y - meanY, 2), 0);
    const ssResidual = dataPoints.reduce((sum, point) => {
      const predicted = slope * point.x + intercept;
      return sum + Math.pow(point.y - predicted, 2);
    }, 0);
    const r2 = 1 - (ssResidual / ssTotal);

    setResult({
      slope,
      intercept,
      r2,
      equation: `y = ${slope.toFixed(4)}x + ${intercept.toFixed(4)}`
    });
  };

  const addDataPoint = () => {
    const x = parseFloat(newX);
    const y = parseFloat(newY);
    
    if (newX.trim() === '' || newY.trim() === '') {
      alert('Please enter both X and Y values');
      return;
    }
    
    if (isNaN(x) || isNaN(y)) {
      alert('Please enter valid numbers for X and Y');
      return;
    }
    
    // Check for duplicate X values (optional, but can affect regression)
    const existingX = dataPoints.find(point => point.x === x);
    if (existingX) {
      if (!confirm(`X value ${x} already exists. Do you want to add another point with the same X value?`)) {
        return;
      }
    }
    
    setDataPoints([...dataPoints, { x, y }]);
    setNewX('');
    setNewY('');
    
    // Clear result if we have new data
    if (result) {
      setResult(null);
    }
  };

  const removeDataPoint = (index: number) => {
    setDataPoints(dataPoints.filter((_, i) => i !== index));
    // Clear result if we removed data
    if (result) {
      setResult(null);
    }
  };

  const addBulkData = () => {
    if (bulkData.trim() === '') {
      alert('Please enter bulk data');
      return;
    }
    
    const lines = bulkData.trim().split('\n');
    const newPoints: DataPoint[] = [];
    const errors: string[] = [];
    
    lines.forEach((line, index) => {
      const trimmedLine = line.trim();
      if (trimmedLine === '') return;
      
      const parts = trimmedLine.split(',').map(p => p.trim());
      if (parts.length !== 2) {
        errors.push(`Line ${index + 1}: Invalid format. Use "x,y" format`);
        return;
      }
      
      const x = parseFloat(parts[0]);
      const y = parseFloat(parts[1]);
      
      if (isNaN(x) || isNaN(y)) {
        errors.push(`Line ${index + 1}: Invalid numbers`);
        return;
      }
      
      newPoints.push({ x, y });
    });
    
    if (errors.length > 0) {
      alert(`Errors found:\n${errors.slice(0, 5).join('\n')}${errors.length > 5 ? '\n...' : ''}`);
      return;
    }
    
    if (newPoints.length === 0) {
      alert('No valid data points found');
      return;
    }
    
    setDataPoints([...dataPoints, ...newPoints]);
    setBulkData('');
    alert(`Successfully added ${newPoints.length} data points`);
    
    // Clear result if we have new data
    if (result) {
      setResult(null);
    }
  };

  const predictY = (x: number): number => {
    if (!result) return 0;
    return result.slope * x + result.intercept;
  };

  const generateRegressionLine = (data: DataPoint[], regressionResult: RegressionResult): DataPoint[] => {
    if (data.length === 0) return [];
    
    const xValues = data.map(point => point.x);
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    
    // Generate points for the regression line
    const linePoints: DataPoint[] = [];
    const steps = 100; // Number of points to generate for smooth line
    
    for (let i = 0; i <= steps; i++) {
      const x = minX + (maxX - minX) * (i / steps);
      const y = regressionResult.slope * x + regressionResult.intercept;
      linePoints.push({ x, y });
    }
    
    return linePoints;
  };

  const exportData = () => {
    if (!result) {
      alert('Please calculate regression first before exporting');
      return;
    }
    
    const exportObj = {
      data: dataPoints,
      result: result,
      timestamp: new Date().toISOString(),
      metadata: {
        version: '1.0',
        description: 'Linear Regression Analysis Export',
        dataPointsCount: dataPoints.length
      }
    };
    
    const dataStr = JSON.stringify(exportObj, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `regression-analysis-${new Date().toISOString().split('T')[0]}-${Date.now()}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.style.display = 'none';
    document.body.appendChild(linkElement);
    linkElement.click();
    document.body.removeChild(linkElement);
    
    alert(`Data exported successfully as ${exportFileDefaultName}`);
  };

  const loadSampleData = (type: 'simple' | 'complex') => {
    let sampleData: DataPoint[];
    let description: string;
    
    if (type === 'simple') {
      sampleData = [
        { x: 1, y: 2.1 },
        { x: 2, y: 3.9 },
        { x: 3, y: 6.2 },
        { x: 4, y: 7.8 },
        { x: 5, y: 10.1 }
      ];
      description = 'Simple linear relationship sample data';
    } else {
      sampleData = [
        { x: 10, y: 25 },
        { x: 20, y: 45 },
        { x: 30, y: 65 },
        { x: 40, y: 85 },
        { x: 50, y: 105 },
        { x: 60, y: 120 },
        { x: 70, y: 145 },
        { x: 80, y: 160 }
      ];
      description = 'Complex linear relationship sample data';
    }
    
    setDataPoints(sampleData);
    setResult(null);
    setProjectName('');
    setProjectDescription('');
    alert(`Loaded ${type} sample data: ${description}\n${sampleData.length} data points loaded. Click "Calculate Regression" to analyze.`);
  };

  const clearAllData = () => {
    if (dataPoints.length > 0 || result) {
      if (!confirm('Are you sure you want to clear all data? This action cannot be undone.')) {
        return;
      }
    }
    
    setDataPoints([]);
    setResult(null);
    setNewX('');
    setNewY('');
    setBulkData('');
    setProjectName('');
    setProjectDescription('');
    alert('All data cleared successfully');
  };

  // Project management functions
  const loadProjects = async () => {
    setIsLoadingProjects(true);
    try {
      const response = await fetch('/api/projects', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        throw new Error(`Failed to load projects: ${response.status}`);
      }
      
      const projects = await response.json();
      setSavedProjects(projects);
    } catch (error) {
      console.error('Error loading projects:', error);
      alert(`Error loading projects: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsLoadingProjects(false);
    }
  };

  const saveProject = async () => {
    if (!projectName.trim()) {
      alert('Project name is required');
      return;
    }

    if (dataPoints.length < 2) {
      alert('Minimal 2 data points diperlukan untuk menyimpan project');
      return;
    }

    try {
      const response = await fetch('/api/projects', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          name: projectName.trim(),
          description: projectDescription.trim() || undefined,
          dataPoints,
          slope: result?.slope,
          intercept: result?.intercept,
          r2: result?.r2,
          equation: result?.equation,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to save project: ${response.status}`);
      }

      const savedProject = await response.json();
      alert(`Project "${savedProject.name}" saved successfully!`);
      setProjectName('');
      setProjectDescription('');
      loadProjects(); // Refresh projects list
    } catch (error) {
      console.error('Error saving project:', error);
      alert(`Error saving project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const loadProject = async (projectId: string) => {
    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to load project: ${response.status}`);
      }
      
      const project = await response.json();
      setDataPoints(project.dataPoints);
      if (project.slope && project.intercept && project.r2 && project.equation) {
        setResult({
          slope: project.slope,
          intercept: project.intercept,
          r2: project.r2,
          equation: project.equation,
        });
      } else {
        setResult(null);
      }
      setShowProjects(false);
      alert(`Project "${project.name}" loaded successfully!`);
    } catch (error) {
      console.error('Error loading project:', error);
      alert(`Error loading project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const deleteProject = async (projectId: string, projectName: string) => {
    if (!confirm(`Are you sure you want to delete project "${projectName}"?`)) {
      return;
    }

    try {
      const response = await fetch(`/api/projects/${projectId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `Failed to delete project: ${response.status}`);
      }

      alert(`Project "${projectName}" deleted successfully!`);
      loadProjects(); // Refresh projects list
    } catch (error) {
      console.error('Error deleting project:', error);
      alert(`Error deleting project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  // Load projects on component mount
  React.useEffect(() => {
    loadProjects();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-2 mb-2">
            <Calculator className="h-8 w-8 text-primary" />
            <h1 className="text-4xl font-bold text-foreground">Linear Regression Calculator</h1>
          </div>
          <p className="text-muted-foreground text-lg mb-4">
            Analisis regresi linear sederhana untuk menemukan hubungan antara variabel X dan Y
          </p>
          
          <div className="flex flex-wrap justify-center gap-2">
            <Button variant="outline" onClick={() => loadSampleData('simple')}>
              <Upload className="h-4 w-4 mr-2" />
              Sample Data (Simple)
            </Button>
            <Button variant="outline" onClick={() => loadSampleData('complex')}>
              <Upload className="h-4 w-4 mr-2" />
              Sample Data (Complex)
            </Button>
            <Button variant="outline" onClick={exportData} disabled={!result}>
              <Download className="h-4 w-4 mr-2" />
              Export Results
            </Button>
            <Button variant="outline" onClick={() => setShowProjects(!showProjects)}>
              <Database className="h-4 w-4 mr-2" />
              Saved Projects ({savedProjects.length})
            </Button>
            <Button variant="destructive" onClick={clearAllData}>
              <Trash2 className="h-4 w-4 mr-2" />
              Clear All
            </Button>
          </div>
        </div>

        {/* Save Project Section */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Save className="h-5 w-5" />
              Save Project
            </CardTitle>
            <CardDescription>
              Simpan hasil analisis regresi Anda ke database
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <Label htmlFor="project-name">Project Name *</Label>
                <Input
                  id="project-name"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder="Enter project name"
                />
              </div>
              <div>
                <Label htmlFor="project-description">Description (Optional)</Label>
                <Textarea
                  id="project-description"
                  value={projectDescription}
                  onChange={(e) => setProjectDescription(e.target.value)}
                  placeholder="Enter project description"
                  rows={3}
                />
              </div>
              <Button 
                onClick={saveProject} 
                disabled={!projectName.trim() || dataPoints.length < 2}
                className="w-full"
              >
                <Save className="h-4 w-4 mr-2" />
                Save Project
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Projects List */}
        {showProjects && (
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderOpen className="h-5 w-5" />
                Saved Projects
              </CardTitle>
              <CardDescription>
                Load atau hapus project yang tersimpan
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoadingProjects ? (
                <div className="text-center py-8">
                  <p>Loading projects...</p>
                </div>
              ) : savedProjects.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Database className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>No saved projects found</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {savedProjects.map((project) => (
                    <div
                      key={project.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex-1">
                        <h4 className="font-semibold">{project.name}</h4>
                        {project.description && (
                          <p className="text-sm text-muted-foreground">{project.description}</p>
                        )}
                        <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                          <span>{project.dataPoints.length} data points</span>
                          {project.equation && (
                            <span className="font-mono">{project.equation}</span>
                          )}
                          <span>{new Date(project.updatedAt).toLocaleDateString()}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => loadProject(project.id)}
                        >
                          <FolderOpen className="h-4 w-4 mr-1" />
                          Load
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => deleteProject(project.id, project.name)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Input Data Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                Input Data
              </CardTitle>
              <CardDescription>
                Masukkan data points untuk analisis regresi linear
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="single" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="single">Single Input</TabsTrigger>
                  <TabsTrigger value="bulk">Bulk Input</TabsTrigger>
                </TabsList>
                
                <TabsContent value="single" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="x-value">Nilai X</Label>
                      <Input
                        id="x-value"
                        type="number"
                        step="any"
                        value={newX}
                        onChange={(e) => setNewX(e.target.value)}
                        placeholder="Masukkan X"
                      />
                    </div>
                    <div>
                      <Label htmlFor="y-value">Nilai Y</Label>
                      <Input
                        id="y-value"
                        type="number"
                        step="any"
                        value={newY}
                        onChange={(e) => setNewY(e.target.value)}
                        placeholder="Masukkan Y"
                      />
                    </div>
                  </div>
                  <Button onClick={addDataPoint} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Tambah Data Point
                  </Button>
                </TabsContent>
                
                <TabsContent value="bulk" className="space-y-4">
                  <div>
                    <Label htmlFor="bulk-data">Bulk Data (format: x,y per baris)</Label>
                    <Textarea
                      id="bulk-data"
                      value={bulkData}
                      onChange={(e) => setBulkData(e.target.value)}
                      placeholder="1,2&#10;2,4&#10;3,5&#10;4,7"
                      rows={6}
                    />
                  </div>
                  <Button onClick={addBulkData} className="w-full">
                    <Plus className="h-4 w-4 mr-2" />
                    Tambah Bulk Data
                  </Button>
                </TabsContent>
              </Tabs>

              <Separator className="my-6" />

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold">Data Points ({dataPoints.length})</h3>
                  <Badge variant="secondary">
                    {dataPoints.length >= 2 ? 'Ready' : 'Need 2+ points'}
                  </Badge>
                </div>
                
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {dataPoints.map((point, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-2 bg-muted rounded-lg"
                    >
                      <span className="font-mono text-sm">
                        X: {point.x}, Y: {point.y}
                      </span>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeDataPoint(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              </div>

              <Button 
                onClick={calculateLinearRegression} 
                className="w-full mt-6"
                disabled={dataPoints.length < 2 || isLoading}
              >
                {isLoading ? 'Calculating...' : 'Calculate Regression'}
              </Button>
            </CardContent>
          </Card>

          {/* Results Section */}
          <Card>
            <CardHeader>
              <CardTitle>Hasil Analisis</CardTitle>
              <CardDescription>
                Hasil perhitungan regresi linear
              </CardDescription>
            </CardHeader>
            <CardContent>
              {result ? (
                <div className="space-y-6">
                  <div className="p-4 bg-primary/10 rounded-lg">
                    <h3 className="font-semibold text-lg mb-2">Persamaan Regresi</h3>
                    <p className="font-mono text-xl text-center py-2 bg-background rounded">
                      {result.equation}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-muted rounded-lg">
                      <Label className="text-sm font-medium">Slope (kemiringan)</Label>
                      <p className="text-2xl font-bold mt-1">{result.slope.toFixed(4)}</p>
                    </div>
                    <div className="p-4 bg-muted rounded-lg">
                      <Label className="text-sm font-medium">Intercept</Label>
                      <p className="text-2xl font-bold mt-1">{result.intercept.toFixed(4)}</p>
                    </div>
                  </div>

                  <div className="p-4 bg-muted rounded-lg">
                    <Label className="text-sm font-medium">R-squared (Koefisien Determinasi)</Label>
                    <p className="text-2xl font-bold mt-1">{result.r2.toFixed(4)}</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      {result.r2 >= 0.9 ? 'Sangat Baik' : 
                       result.r2 >= 0.7 ? 'Baik' : 
                       result.r2 >= 0.5 ? 'Cukup' : 'Kurang Baik'}
                    </p>
                  </div>

                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h3 className="font-semibold mb-3">Prediksi</h3>
                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          step="any"
                          placeholder="Masukkan X"
                          id="predict-x"
                          className="flex-1"
                        />
                        <Button
                          variant="outline"
                          onClick={() => {
                            const input = document.getElementById('predict-x') as HTMLInputElement;
                            const xValue = input.value.trim();
                            
                            if (xValue === '') {
                              alert('Please enter a value for X');
                              return;
                            }
                            
                            const x = parseFloat(xValue);
                            if (isNaN(x)) {
                              alert('Please enter a valid number for X');
                              return;
                            }
                            
                            const predictedY = predictY(x);
                            alert(`Prediksi Y untuk X=${x}: ${predictedY.toFixed(4)}`);
                          }}
                        >
                          Prediksi
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="p-4 bg-green-50 rounded-lg">
                    <h3 className="font-semibold mb-2">Interpretasi Hasil</h3>
                    <div className="space-y-2 text-sm">
                      <p><strong>Slope ({result.slope.toFixed(4)}):</strong> Setiap penambahan 1 unit X, Y bertambah {result.slope.toFixed(4)} unit</p>
                      <p><strong>Intercept ({result.intercept.toFixed(4)}):</strong> Nilai Y ketika X = 0</p>
                      <p><strong>R² ({result.r2.toFixed(4)}):</strong> {result.r2 >= 0.9 ? 'Model sangat baik' : result.r2 >= 0.7 ? 'Model baik' : result.r2 >= 0.5 ? 'Model cukup' : 'Model kurang baik'} - {(result.r2 * 100).toFixed(1)}% variansi Y dapat dijelaskan oleh X</p>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Calculator className="h-12 w-12 mx-auto mb-4 opacity-50" />
                  <p>Belum ada hasil. Masukkan data dan klik "Calculate Regression"</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Visualization Section */}
        {result && dataPoints.length > 0 && (
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Visualisasi Data</CardTitle>
              <CardDescription>
                Scatter plot dengan garis regresi linear
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="h-96 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      type="number"
                      dataKey="x"
                      domain={['dataMin - 1', 'dataMax + 1']}
                      label={{ value: 'Variabel X', position: 'insideBottom', offset: -10 }}
                    />
                    <YAxis 
                      type="number"
                      domain={['dataMin - 1', 'dataMax + 1']}
                      label={{ value: 'Variabel Y', angle: -90, position: 'insideLeft' }}
                    />
                    <Tooltip 
                      formatter={(value: number, name: string) => [
                        value.toFixed(4), 
                        name
                      ]}
                      labelFormatter={(label) => `X: ${label}`}
                    />
                    <Legend />
                    <Scatter 
                      name="Data Points" 
                      data={dataPoints}
                      fill="#3b82f6"
                    />
                    <Scatter 
                      name="Regression Line" 
                      data={generateRegressionLine(dataPoints, result)}
                      fill="#ef4444"
                      line={{ stroke: '#ef4444', strokeWidth: 2 }}
                      shape="none"
                    />
                  </ScatterChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                <div className="text-center">
                  <p className="font-medium">Data Points</p>
                  <p className="text-2xl font-bold text-blue-600">{dataPoints.length}</p>
                </div>
                <div className="text-center">
                  <p className="font-medium">R-squared</p>
                  <p className="text-2xl font-bold text-green-600">{result.r2.toFixed(4)}</p>
                </div>
                <div className="text-center">
                  <p className="font-medium">Slope</p>
                  <p className="text-2xl font-bold text-purple-600">{result.slope.toFixed(4)}</p>
                </div>
                <div className="text-center">
                  <p className="font-medium">Intercept</p>
                  <p className="text-2xl font-bold text-orange-600">{result.intercept.toFixed(4)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
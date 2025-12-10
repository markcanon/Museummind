import { useState } from "react";
import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { 
  Loader2, 
  ChevronLeft, 
  Search, 
  Grid3X3, 
  X,
  Filter,
  FolderOpen,
  Maximize2
} from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface CollectionData {
  id: number;
  name: string;
  description: string | null;
  defaultGridLayout: string;
  subCollections: {
    id: number;
    name: string;
    collectionArea: string;
    description: string | null;
  }[];
  images: {
    id: number;
    fileUrl: string;
    fileName: string;
    subCollectionId: number | null;
    dublinCore: Record<string, string>;
    sortOrder: number;
  }[];
}

interface DublinCoreField {
  key: string;
  label: string;
}

const DUBLIN_CORE_FIELDS: DublinCoreField[] = [
  { key: 'collectionArea', label: 'Collection Area' },
  { key: 'title', label: 'Title' },
  { key: 'creator', label: 'Creator' },
  { key: 'subject', label: 'Subject' },
  { key: 'description', label: 'Description' },
  { key: 'publisher', label: 'Publisher' },
  { key: 'contributor', label: 'Contributor' },
  { key: 'date', label: 'Date' },
  { key: 'type', label: 'Type' },
  { key: 'format', label: 'Format' },
  { key: 'identifier', label: 'Identifier' },
  { key: 'source', label: 'Source' },
  { key: 'language', label: 'Language' },
  { key: 'relation', label: 'Relation' },
  { key: 'coverage', label: 'Coverage' },
  { key: 'rights', label: 'Rights' },
];

export default function Collection() {
  const { token } = useParams<{ token: string }>();
  
  const [selectedSubCollection, setSelectedSubCollection] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, Set<string>>>({});
  const [showFilters, setShowFilters] = useState(true);
  const [selectedImage, setSelectedImage] = useState<CollectionData["images"][0] | null>(null);
  const [gridLayout, setGridLayout] = useState("3x3");
  const [showSubCollectionList, setShowSubCollectionList] = useState(true);

  const { data: collectionData, isLoading, isError } = useQuery<CollectionData>({
    queryKey: ['/api/public/collection', token],
    queryFn: async () => {
      const res = await fetch(`/api/public/collection/${token}`);
      if (!res.ok) throw new Error('Failed to load collection');
      return res.json();
    },
    enabled: !!token,
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading collection...</p>
        </div>
      </div>
    );
  }

  if (isError || !collectionData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-900">
        <div className="text-center">
          <Grid3X3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h2 className="text-xl font-semibold mb-2">Collection Not Found</h2>
          <p className="text-muted-foreground">This collection may have been removed or the link is invalid.</p>
        </div>
      </div>
    );
  }

  const toggleFilter = (field: string, value: string) => {
    setActiveFilters(prev => {
      const fieldFilters = prev[field] || new Set<string>();
      const newFilters = new Set(fieldFilters);
      if (newFilters.has(value)) {
        newFilters.delete(value);
      } else {
        newFilters.add(value);
      }
      return { ...prev, [field]: newFilters };
    });
  };

  const getFilterOptions = (field: string): string[] => {
    const options = new Set<string>();
    collectionData.images.forEach(img => {
      const value = img.dublinCore?.[field];
      if (value && value.trim()) {
        options.add(value);
      }
    });
    return Array.from(options).sort();
  };

  const filteredImages = collectionData.images.filter(img => {
    if (selectedSubCollection && img.subCollectionId !== selectedSubCollection) {
      return false;
    }
    
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      const matchesSearch = 
        img.fileName.toLowerCase().includes(query) ||
        Object.values(img.dublinCore || {}).some(v => 
          v?.toLowerCase().includes(query)
        );
      if (!matchesSearch) return false;
    }
    
    for (const [field, values] of Object.entries(activeFilters)) {
      if (values.size > 0) {
        const imgValue = img.dublinCore?.[field];
        if (!imgValue || !values.has(imgValue)) {
          return false;
        }
      }
    }
    
    return true;
  });

  const getGridCols = () => {
    switch (gridLayout) {
      case '1': return 'grid-cols-1';
      case '2x2': return 'grid-cols-2';
      case '3x3': return 'grid-cols-3';
      case '4x4': return 'grid-cols-4';
      case '5x5': return 'grid-cols-5';
      default: return 'grid-cols-3';
    }
  };

  const activeFilterCount = Object.values(activeFilters).reduce((sum, set) => sum + set.size, 0);

  if (showSubCollectionList && collectionData.subCollections.length > 0 && !selectedSubCollection) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold mb-2" data-testid="collection-title">
              {collectionData.name}
            </h1>
            {collectionData.description && (
              <p className="text-muted-foreground" data-testid="collection-description">
                {collectionData.description}
              </p>
            )}
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div 
              className="p-6 border rounded-lg bg-white dark:bg-gray-800 cursor-pointer hover:border-primary transition-colors"
              onClick={() => {
                setSelectedSubCollection(null);
                setShowSubCollectionList(false);
              }}
              data-testid="button-view-all"
            >
              <Grid3X3 className="w-8 h-8 mb-3 text-primary" />
              <h3 className="font-semibold mb-1">View All</h3>
              <p className="text-sm text-muted-foreground">
                Browse all {collectionData.images.length} images
              </p>
            </div>
            
            {collectionData.subCollections.map(sub => {
              const imageCount = collectionData.images.filter(img => img.subCollectionId === sub.id).length;
              return (
                <div 
                  key={sub.id}
                  className="p-6 border rounded-lg bg-white dark:bg-gray-800 cursor-pointer hover:border-primary transition-colors"
                  onClick={() => {
                    setSelectedSubCollection(sub.id);
                    setShowSubCollectionList(false);
                  }}
                  data-testid={`subcollection-link-${sub.id}`}
                >
                  <FolderOpen className="w-8 h-8 mb-3 text-muted-foreground" />
                  <h3 className="font-semibold mb-1">{sub.name}</h3>
                  <p className="text-sm text-muted-foreground">
                    {imageCount} images
                  </p>
                  {sub.description && (
                    <p className="text-xs text-muted-foreground mt-2 line-clamp-2">
                      {sub.description}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex">
      {showFilters && (
        <div className="w-72 border-r bg-white dark:bg-gray-800 p-4 shrink-0">
          <div className="mb-4">
            <div className="flex items-center justify-between mb-4">
              <Button 
                variant="ghost" 
                size="sm"
                onClick={() => {
                  setSelectedSubCollection(null);
                  setShowSubCollectionList(true);
                }}
                data-testid="button-back-to-collections"
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Collections
              </Button>
              <Button 
                variant="ghost" 
                size="icon"
                onClick={() => setShowFilters(false)}
                data-testid="button-hide-filters"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            
            <h2 className="font-semibold mb-2" data-testid="text-collection-name">{collectionData.name}</h2>
            
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search images..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
                data-testid="input-search"
              />
            </div>
          </div>
          
          <div className="mb-4">
            <label className="text-sm font-medium mb-2 block">Sub-Collection</label>
            <Select 
              value={selectedSubCollection?.toString() || "all"} 
              onValueChange={(v) => setSelectedSubCollection(v === "all" ? null : parseInt(v))}
            >
              <SelectTrigger data-testid="select-subcollection-filter">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Collections</SelectItem>
                {collectionData.subCollections.map(sub => (
                  <SelectItem key={sub.id} value={sub.id.toString()}>
                    {sub.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <ScrollArea className="h-[calc(100vh-280px)]">
            <div className="space-y-4">
              {DUBLIN_CORE_FIELDS.slice(0, 6).map(field => {
                const options = getFilterOptions(field.key);
                if (options.length === 0) return null;
                
                return (
                  <div key={field.key}>
                    <label className="text-sm font-medium mb-2 block">{field.label}</label>
                    <div className="space-y-1">
                      {options.slice(0, 5).map(option => (
                        <div key={option} className="flex items-center gap-2">
                          <Checkbox
                            checked={activeFilters[field.key]?.has(option) || false}
                            onCheckedChange={() => toggleFilter(field.key, option)}
                            id={`filter-${field.key}-${option}`}
                            data-testid={`filter-checkbox-${field.key}-${option.replace(/\s+/g, '-')}`}
                          />
                          <label 
                            htmlFor={`filter-${field.key}-${option}`}
                            className="text-sm truncate cursor-pointer"
                          >
                            {option}
                          </label>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </ScrollArea>
          
          {activeFilterCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="w-full mt-4"
              onClick={() => setActiveFilters({})}
              data-testid="button-clear-filters"
            >
              Clear {activeFilterCount} Filters
            </Button>
          )}
        </div>
      )}
      
      <div className="flex-1 p-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            {!showFilters && (
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setShowFilters(true)}
                data-testid="button-show-filters"
              >
                <Filter className="w-4 h-4 mr-1" />
                Filters
                {activeFilterCount > 0 && (
                  <Badge variant="secondary" className="ml-1">{activeFilterCount}</Badge>
                )}
              </Button>
            )}
            <span className="text-sm text-muted-foreground">
              {filteredImages.length} of {collectionData.images.length} images
            </span>
          </div>
          
          <div className="flex items-center gap-2">
            {['1', '2x2', '3x3', '4x4', '5x5'].map(layout => (
              <Button
                key={layout}
                variant={gridLayout === layout ? 'default' : 'outline'}
                size="sm"
                onClick={() => setGridLayout(layout)}
                data-testid={`button-grid-${layout}`}
              >
                {layout}
              </Button>
            ))}
          </div>
        </div>
        
        <div className={`grid gap-4 ${getGridCols()}`}>
          {filteredImages.map(img => (
            <div 
              key={img.id}
              className="relative aspect-square rounded-lg overflow-hidden bg-gray-200 dark:bg-gray-700 cursor-pointer group"
              onClick={() => setSelectedImage(img)}
              data-testid={`image-card-${img.id}`}
            >
              <img
                src={img.fileUrl}
                alt={img.dublinCore?.title || img.fileName}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col justify-end p-3">
                <p className="text-white text-sm font-medium truncate">
                  {img.dublinCore?.title || img.fileName}
                </p>
                {img.dublinCore?.creator && (
                  <p className="text-white/70 text-xs truncate">
                    {img.dublinCore.creator}
                  </p>
                )}
                <Button
                  size="icon"
                  variant="ghost"
                  className="absolute top-2 right-2 text-white hover:bg-white/20"
                >
                  <Maximize2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
        
        {filteredImages.length === 0 && (
          <div className="text-center py-12">
            <Grid3X3 className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
            <h3 className="font-medium mb-2">No Images Found</h3>
            <p className="text-sm text-muted-foreground">
              Try adjusting your filters or search query.
            </p>
          </div>
        )}
      </div>
      
      <Dialog open={!!selectedImage} onOpenChange={(open) => !open && setSelectedImage(null)}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedImage?.dublinCore?.title || selectedImage?.fileName}
            </DialogTitle>
          </DialogHeader>
          
          {selectedImage && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="aspect-square rounded-lg overflow-hidden bg-gray-100 dark:bg-gray-800">
                <img
                  src={selectedImage.fileUrl}
                  alt={selectedImage.dublinCore?.title || selectedImage.fileName}
                  className="w-full h-full object-contain"
                  data-testid="lightbox-image"
                />
              </div>
              
              <div>
                <h4 className="font-medium mb-4">Dublin Core Metadata</h4>
                <div className="space-y-3">
                  {DUBLIN_CORE_FIELDS.map(field => {
                    const value = selectedImage.dublinCore?.[field.key];
                    if (!value) return null;
                    
                    return (
                      <div key={field.key}>
                        <label className="text-xs text-muted-foreground uppercase tracking-wide">
                          {field.label}
                        </label>
                        <p className="text-sm" data-testid={`metadata-${field.key}`}>
                          {value}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

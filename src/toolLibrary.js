// Everyone sees the same tool catalogue; the filters never hide tools by device.
export const toolCategories = [
  { id: 'all', label: 'All tools', items: [] },
  { id: 'model', label: '3D & CAD', items: ['studio', 'advanced', 'beginner', 'sketch3d', 'lathe', 'gear', 'nameplate', 'meshstep'] },
  { id: 'creative', label: 'Creative', items: ['chisel', 'signs', 'neon', 'layerscape', 'voxel', 'bricks', 'cosforge', 'colorLitho', 'gameStudio'] },
  { id: 'spaces', label: 'Spaces', items: ['arch', 'floorplan', 'marble', 'scanStudio'] },
  { id: 'fabricate', label: 'Make & print', items: ['print', 'cam'] },
  { id: 'learn', label: 'Learn', items: ['tutorials', 'academy'] },
];
export function filterTools(tools, category, query) {
  const allowed = toolCategories.find(c => c.id === category)?.items;
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  return tools.filter(([key, title, description]) =>
    (category === 'all' || !allowed || allowed.includes(key)) &&
    words.every(word => `${key} ${title} ${description}`.toLowerCase().includes(word))
  );
}

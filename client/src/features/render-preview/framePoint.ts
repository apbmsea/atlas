/** Переводит клик в координаты кадра 0…1, исключая поля object-fit: contain. */
export function framePoint(image: HTMLImageElement, clientX: number, clientY: number, aspectRatio: number) {
  const box = image.getBoundingClientRect();
  if (!aspectRatio || !box.width || !box.height) return null;
  const width = Math.min(box.width, box.height * aspectRatio);
  const height = width / aspectRatio;
  const x = (clientX - box.left - (box.width - width) / 2) / width;
  const y = (clientY - box.top - (box.height - height) / 2) / height;
  return x >= 0 && x < 1 && y >= 0 && y < 1 ? { x, y } : null;
}

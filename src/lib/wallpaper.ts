export async function wallpaper(file: File) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 15000000
  )
    throw Error();
  const image = await createImageBitmap(file),
    canvas = document.createElement("canvas");
  for (
    let scale = Math.min(1, 1920 / Math.max(image.width, image.height));
    scale > 0.015;
    scale *= 0.78
  ) {
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));
    canvas
      .getContext("2d")!
      .drawImage(image, 0, 0, canvas.width, canvas.height);
    const result = canvas.toDataURL("image/webp", 0.82);
    if (result.length < 819200) {
      image.close();
      return result;
    }
  }
  image.close();
  throw Error();
}

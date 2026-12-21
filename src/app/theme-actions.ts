"use server";
import { requireUser } from "@/lib/auth";
import { schema, type ThemeConfig } from "@/lib/theme";
import { query, sql } from "@/lib/db";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
export async function saveTheme(
  config: ThemeConfig,
  mode: "apply" | "copy" | "replace" | "remove" = "apply",
  id = "",
) {
  const u = await requireUser();
  const valid = schema.safeParse(config);
  if (!valid.success || typeof id !== "string" || id.length > 100) return false;
  if(valid.data.background.image?.dataUrl.startsWith("data:"))return false
const json = JSON.stringify(valid.data);
  if (mode === "apply") {
    await query(
      sql`update user_settings set theme=${json},updated_at=current_timestamp where user_id=${u.id}`,
    );
    (await cookies()).set(
      "lifeos-theme",
      JSON.stringify({
        ...valid.data,
        name:valid.data.name,avatar:undefined,favourites:[],schedule:[],
        custom: undefined,
        background: { ...valid.data.background, image: undefined },
      }),
      { httpOnly: true, sameSite: "lax", secure: true, maxAge: 31536000 },
    );
  } else if (mode === "copy")
    await query(
      sql`insert into saved_themes(id,user_id,name,config) values(${crypto.randomUUID()},${u.id},${valid.data.name},${json})`,
    );
  else if (mode === "replace")
    await query(
      sql`update saved_themes set name=${valid.data.name},config=${json},updated_at=current_timestamp where id=${id} and user_id=${u.id}`,
    );
  else if (mode === "remove")
    await query(
      sql`delete from saved_themes where id=${id} and user_id=${u.id}`,
    );
  else return false;
  revalidatePath("/", "layout");
  return true;
}

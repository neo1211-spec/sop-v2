import { NextRequest, NextResponse } from 'next/server';
import { getServiceClient } from '@/lib/supabase';
import { requireAuth, guard } from '@/lib/auth';

const BUCKET = 'note-images';
const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';

export async function GET(request: NextRequest) {
  return guard(await requireAuth(), async () => {
    const pid = new URL(request.url).searchParams.get('product_id');
    if (!pid) return NextResponse.json({ error: 'Missing product_id' }, { status: 400 });
    const { data } = await getServiceClient().from('notes').select('*, images:note_images(*), creator:created_by(id, username)').eq('product_id', pid).order('created_at', { ascending: false });
    return NextResponse.json({ notes: data });
  });
}

export async function POST(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const formData = await request.formData();
    const product_id = formData.get('product_id') as string;
    const check_item_id = formData.get('check_item_id') as string;
    const content = (formData.get('content') as string) || '';
    const files = formData.getAll('images') as File[];

    if (!product_id) return NextResponse.json({ error: 'Missing product_id' }, { status: 400 });

    const supabase = getServiceClient();

    // Create note
    const { data: note } = await supabase.from('notes').insert({ product_id, check_item_id: check_item_id || null, content, created_by: user.id }).select().single();
    if (!note) return NextResponse.json({ error: 'Failed to create note' }, { status: 500 });

    // Upload images
    const imageUrls: string[] = [];
    for (const file of files) {
      if (!file || !(file instanceof File)) continue;
      if (file.size > 10 * 1024 * 1024) continue; // 10MB limit
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) continue;

      const ext = file.name.split('.').pop() || 'jpg';
      const path = `${user.id}/${note.id}/${Date.now()}.${ext}`;
      const buffer = Buffer.from(await file.arrayBuffer());

      const { error: uploadErr } = await supabase.storage.from(BUCKET).upload(path, buffer, {
        contentType: file.type, upsert: true,
      });

      if (!uploadErr) {
        const url = `${SUPABASE_URL}/storage/v1/object/public/${BUCKET}/${path}`;
        imageUrls.push(url);
      }
    }

    // Save image URLs
    if (imageUrls.length > 0) {
      await supabase.from('note_images').insert(imageUrls.map(url => ({ note_id: note.id, image_url: url })));
    }

    await supabase.from('operation_logs').insert({
      user_id: user.id, username: user.username,
      product_id, action_type: 'note_add', details: `添加了备注（${imageUrls.length} 张图片）`,
    });

    const { data: fullNote } = await supabase.from('notes').select('*, images:note_images(*), creator:created_by(id, username)').eq('id', note.id).single();
    return NextResponse.json({ note: fullNote }, { status: 201 });
  });
}

export async function DELETE(request: NextRequest) {
  return guard(await requireAuth(), async (user) => {
    const noteId = new URL(request.url).searchParams.get('id');
    if (!noteId) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

    const supabase = getServiceClient();

    if (user.role === 'operator') {
      const { data: note } = await supabase.from('notes').select('*, products!inner(owner_id)').eq('id', noteId).single();
      if (!note || (note as any).products?.owner_id !== user.id) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Delete storage images
    const { data: images } = await supabase.from('note_images').select('image_url').eq('note_id', noteId);
    if (images) {
      for (const img of images) {
        const path = img.image_url.split(`/${BUCKET}/`)[1];
        if (path) await supabase.storage.from(BUCKET).remove([path]);
      }
    }

    await supabase.from('notes').delete().eq('id', noteId);
    return NextResponse.json({ success: true });
  });
}

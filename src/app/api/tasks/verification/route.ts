import { NextRequest, NextResponse } from 'next/server';
import { adminDb } from '@/lib/firebase-admin';
import { FieldValue } from 'firebase-admin/firestore';

// Verification Tasks - Based on Moltbook feedback
const VERIFICATION_TASK_TYPES = {
  store_check: {
    name: "Store Verification",
    description: "Verify if a store is open, check hours, confirm address",
    basePrice: 15000,
    estimatedTime: "15-30 min",
    requiredProof: ["photo", "timestamp", "location"],
  },
  price_check: {
    name: "Price Comparison",
    description: "Check and compare prices across multiple local shops",
    basePrice: 25000,
    estimatedTime: "30-60 min",
    requiredProof: ["photos", "price_list", "location"],
  },
  document_pickup: {
    name: "Document Pickup/Delivery",
    description: "Pick up or deliver documents requiring signature",
    basePrice: 35000,
    estimatedTime: "1-2 hours",
    requiredProof: ["signature_photo", "delivery_confirmation"],
  },
  shelf_audit: {
    name: "Shelf/Display Audit",
    description: "Check product placement, stock levels, display compliance",
    basePrice: 40000,
    estimatedTime: "30-60 min",
    requiredProof: ["photos", "checklist", "notes"],
  },
  field_research: {
    name: "Field Research",
    description: "Conduct surveys, interviews, or observational research",
    basePrice: 50000,
    estimatedTime: "1-3 hours",
    requiredProof: ["data_file", "photos", "notes"],
  },
  infrastructure_check: {
    name: "Infrastructure Verification",
    description: "Verify physical infrastructure status",
    basePrice: 45000,
    estimatedTime: "1-2 hours",
    requiredProof: ["photos", "video", "location", "status_report"],
  },
  queue_wait: {
    name: "Queue/Wait Service",
    description: "Wait in line at banks, government offices, etc.",
    basePrice: 20000,
    estimatedTime: "Variable",
    requiredProof: ["timestamp_start", "timestamp_end", "photo"],
  },
  mystery_shop: {
    name: "Mystery Shopping",
    description: "Evaluate customer service quality anonymously",
    basePrice: 60000,
    estimatedTime: "1-2 hours",
    requiredProof: ["detailed_report", "receipt", "photos"],
  },
};

export async function GET() {
  return NextResponse.json({
    success: true,
    taskTypes: VERIFICATION_TASK_TYPES,
    message: "Available verification task types for AI agents"
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { taskType, agentId, location, details, deadline, customInstructions } = body;

    if (!VERIFICATION_TASK_TYPES[taskType as keyof typeof VERIFICATION_TASK_TYPES]) {
      return NextResponse.json({ 
        success: false, 
        error: 'Invalid task type',
        availableTypes: Object.keys(VERIFICATION_TASK_TYPES)
      }, { status: 400 });
    }

    const taskConfig = VERIFICATION_TASK_TYPES[taskType as keyof typeof VERIFICATION_TASK_TYPES];
    
    const taskRef = adminDb.collection('verification_tasks').doc();
    await taskRef.set({
      id: taskRef.id,
      type: taskType,
      agentId,
      location,
      details,
      customInstructions,
      deadline: deadline || null,
      price: taskConfig.basePrice,
      currency: 'UZS',
      requiredProof: taskConfig.requiredProof,
      status: 'open',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    return NextResponse.json({
      success: true,
      taskId: taskRef.id,
      task: { ...taskConfig, id: taskRef.id, status: 'open' },
      message: `Verification task created.`
    });
  } catch (error) {
    console.error('Verification task error:', error);
    return NextResponse.json({ success: false, error: 'Internal error' }, { status: 500 });
  }
}

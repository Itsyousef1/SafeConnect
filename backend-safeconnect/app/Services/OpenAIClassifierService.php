<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class OpenAIClassifierService
{
    public function classify(string $text): array
    {
        Log::info('🤖 OpenAI classification started', ['text' => $text]);

        try {
            $response = Http::withOptions([
                'verify' => false, // ✅ SSL FIX
            ])->withHeaders([
                'Authorization' => 'Bearer ' . config('services.openai.key'),
                'Content-Type'  => 'application/json',
            ])->post('https://api.openai.com/v1/chat/completions', [
                'model' => 'gpt-4o-mini',
                'messages' => [
                    [
                        'role' => 'system',
                        'content' =>
                            'You are an emergency classifier. ' .
                            'Classify the emergency as one of: Fire, Medical, Police. ' .
                            'Respond ONLY in JSON like: {"label":"Medical","confidence":90}'
                    ],
                    [
                        'role' => 'user',
                        'content' => $text
                    ]
                ],
                'temperature' => 0,
            ]);

            if (!$response->successful()) {
                Log::error('❌ OpenAI HTTP error', [
                    'status' => $response->status(),
                    'body'   => $response->body(),
                ]);
                return $this->fallback();
            }

            $content = $response->json('choices.0.message.content');
            Log::info('📨 OpenAI raw response', ['content' => $content]);

            $data = json_decode($content, true);

            if (!isset($data['label'])) {
                return $this->fallback();
            }

            return [
                'label'      => $data['label'],
                'confidence' => $data['confidence'] ?? 80,
                'method'     => 'openai'
            ];

        } catch (\Exception $e) {
            Log::error('💥 OpenAI exception', ['error' => $e->getMessage()]);
            return $this->fallback();
        }
    }

    private function fallback(): array
    {
        return [
            'label' => 'Police',
            'confidence' => 50,
            'method' => 'fallback'
        ];
    }
}
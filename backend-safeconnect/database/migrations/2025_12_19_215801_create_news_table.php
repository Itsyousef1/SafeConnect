<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('news', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('alert_id')->nullable(); // optional link to alerts
            $table->string('title');
            $table->text('message');
            $table->string('type')->default('general'); // fire, police, medical, general
            $table->boolean('is_active')->default(true);

            $table->timestamps();

            $table->foreign('alert_id')
                  ->references('id')->on('alerts')
                  ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('news');
    }
};

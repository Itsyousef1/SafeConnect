<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('alerts', function (Blueprint $table) {
            $table->id();

            $table->unsignedBigInteger('user_id');   // who sent the alert
            $table->unsignedBigInteger('agency_id')->nullable(); // who handles it

            $table->string('type');  // fire, robbery, accident, etc. (AI decides)
            $table->text('description')->nullable(); // user message
            $table->integer('severity')->default(1); // optional: 1-5
            $table->enum('status', ['active', 'resolved'])->default('active');

            $table->double('latitude');
            $table->double('longitude');
            $table->string('address')->nullable(); // optional

            $table->integer('category_confidence')->nullable(); // AI confidence %

            $table->timestamps();

            // Foreign keys
            $table->foreign('user_id')
                ->references('id')->on('users')
                ->onDelete('cascade');

            $table->foreign('agency_id')
                ->references('id')->on('agencies')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alerts');
    }
};

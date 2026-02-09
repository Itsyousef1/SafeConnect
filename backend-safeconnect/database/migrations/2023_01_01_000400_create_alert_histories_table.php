<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('alert_histories', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('alert_id');
             $table->unsignedBigInteger('web_user_id')->nullable();
            $table->string('status'); // 'active', 'in_progress', 'resolved'
            $table->text('note')->nullable();
            $table->unsignedBigInteger('changed_by')->nullable();
            $table->timestamps();

           $table->foreign('alert_id')
                ->references('id')->on('alerts')
                ->onDelete('cascade');

            $table->foreign('web_user_id')
                ->references('id')->on('web_users')
                ->nullOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('alert_histories');
    }
};

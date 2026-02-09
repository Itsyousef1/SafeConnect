<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('alerts', function (Blueprint $table) {
            // Add classification_method field
            $table->string('classification_method')->nullable()->after('category_confidence');
            
            // Change status enum to match your controller (from 'active', 'resolved' to 'Sent', 'Processing', etc.)
            // OR keep as is and update your controller
        });
    }

    public function down()
    {
        Schema::table('alerts', function (Blueprint $table) {
            $table->dropColumn('classification_method');
        });
    }
};
'use client'

import { useState } from 'react';
import { Compass, Info, X } from 'lucide-react';

interface OrientationGuideProps {
  className?: string;
}

/**
 * OrientationGuide component
 * Helps users understand the cube orientation when manually inputting their cube configuration
 */
export function OrientationGuide({ className = '' }: OrientationGuideProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  return (
    <div className={className}>
      {/* Compact Button */}
      {!isExpanded && (
        <button
          onClick={() => setIsExpanded(true)}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 hover:bg-blue-200 dark:bg-blue-900/30 dark:hover:bg-blue-900/50 text-blue-800 dark:text-blue-200 rounded-lg transition-colors border border-blue-300 dark:border-blue-700"
        >
          <Compass className="w-4 h-4" />
          <span className="font-medium">How to hold your cube</span>
          <Info className="w-4 h-4" />
        </button>
      )}

      {/* Expanded Guide */}
      {isExpanded && (
        <div className="bg-gradient-to-br from-blue-50 to-indigo-50 dark:from-blue-900/20 dark:to-indigo-900/20 rounded-lg p-6 border border-blue-200 dark:border-blue-800">
          <div className="flex justify-between items-start mb-4">
            <div className="flex items-center gap-2">
              <Compass className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-lg font-bold text-gray-900 dark:text-white">
                Cube Orientation Guide
              </h3>
            </div>
            <button
              onClick={() => setIsExpanded(false)}
              className="text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition-colors"
              aria-label="Close guide"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            {/* Left Column: 3D Cube Visualization */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                1. Hold your physical cube like this:
              </h4>

              {/* 3D Cube Diagram */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-6 border border-gray-200 dark:border-gray-700">
                <div className="flex justify-center items-center">
                  <svg width="200" height="200" viewBox="0 0 200 200" className="drop-shadow-lg">
                    {/* Back face (B) - Blue */}
                    <polygon
                      points="60,40 140,40 120,60 80,60"
                      fill="#3b82f6"
                      stroke="#1e40af"
                      strokeWidth="2"
                    />
                    <text x="100" y="55" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">B</text>

                    {/* Top face (U) - White */}
                    <polygon
                      points="60,40 80,60 120,60 140,40"
                      fill="#ffffff"
                      stroke="#9ca3af"
                      strokeWidth="2"
                    />
                    <text x="100" y="55" textAnchor="middle" fill="#374151" fontSize="14" fontWeight="bold">U</text>

                    {/* Left face (L) - Orange */}
                    <polygon
                      points="40,60 60,40 60,120 40,140"
                      fill="#f97316"
                      stroke="#c2410c"
                      strokeWidth="2"
                    />
                    <text x="50" y="95" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">L</text>

                    {/* Right face (R) - Red */}
                    <polygon
                      points="140,40 160,60 160,140 140,120"
                      fill="#ef4444"
                      stroke="#b91c1c"
                      strokeWidth="2"
                    />
                    <text x="150" y="95" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">R</text>

                    {/* Front face (F) - Green */}
                    <polygon
                      points="40,140 60,120 140,120 160,140"
                      fill="#22c55e"
                      stroke="#15803d"
                      strokeWidth="2"
                    />
                    <text x="100" y="135" textAnchor="middle" fill="white" fontSize="14" fontWeight="bold">F</text>

                    {/* Bottom edge indication */}
                    <polygon
                      points="40,140 60,160 140,160 160,140"
                      fill="#eab308"
                      stroke="#a16207"
                      strokeWidth="2"
                      opacity="0.7"
                    />
                    <text x="100" y="155" textAnchor="middle" fill="white" fontSize="12" fontWeight="bold">D</text>
                  </svg>
                </div>

                <div className="mt-4 space-y-2 text-sm text-gray-700 dark:text-gray-300">
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-white border-2 border-gray-400 rounded"></div>
                    <span><strong>White</strong> on top (U)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-yellow-400 border-2 border-yellow-600 rounded"></div>
                    <span><strong>Yellow</strong> on bottom (D)</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 bg-green-500 border-2 border-green-700 rounded"></div>
                    <span><strong>Green</strong> facing you (F)</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Net Layout */}
            <div>
              <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3">
                2. Match colors to this net layout:
              </h4>

              {/* Net Layout Diagram */}
              <div className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
                <div className="inline-block">
                  {/* U */}
                  <div className="flex justify-center mb-1">
                    <div className="w-16 h-16 bg-white border-2 border-gray-400 rounded flex items-center justify-center text-gray-700 font-bold text-lg">
                      U
                    </div>
                  </div>

                  {/* L F R */}
                  <div className="flex gap-1 mb-1">
                    <div className="w-16 h-16 bg-orange-500 border-2 border-orange-700 rounded flex items-center justify-center text-white font-bold text-lg">
                      L
                    </div>
                    <div className="w-16 h-16 bg-green-500 border-2 border-green-700 rounded flex items-center justify-center text-white font-bold text-lg">
                      F
                    </div>
                    <div className="w-16 h-16 bg-red-500 border-2 border-red-700 rounded flex items-center justify-center text-white font-bold text-lg">
                      R
                    </div>
                  </div>

                  {/* D */}
                  <div className="flex justify-center mb-1">
                    <div className="w-16 h-16 bg-yellow-400 border-2 border-yellow-600 rounded flex items-center justify-center text-gray-700 font-bold text-lg">
                      D
                    </div>
                  </div>

                  {/* B */}
                  <div className="flex justify-center">
                    <div className="w-16 h-16 bg-blue-500 border-2 border-blue-700 rounded flex items-center justify-center text-white font-bold text-lg">
                      B
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-4 p-3 bg-blue-100 dark:bg-blue-900/30 rounded-lg border border-blue-300 dark:border-blue-700">
                <p className="text-sm text-blue-800 dark:text-blue-200 leading-relaxed">
                  <strong>Tip:</strong> Start by setting the center stickers (marked with a ring). These never move and define each face&apos;s color!
                </p>
              </div>
            </div>
          </div>

          {/* Additional Instructions */}
          <div className="mt-6 pt-4 border-t border-blue-200 dark:border-blue-700">
            <h4 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Step-by-step:
            </h4>
            <ol className="space-y-1 text-sm text-gray-700 dark:text-gray-300 list-decimal list-inside">
              <li>Hold your cube with <strong>white on top</strong> and <strong>green facing you</strong></li>
              <li>Look at the top face (white) - click stickers in the visualization to match</li>
              <li>Work through each face: Left (orange), Front (green), Right (red), Bottom (yellow), Back (blue)</li>
              <li>Make sure you have exactly 9 stickers of each color (shown in the color picker)</li>
            </ol>
          </div>
        </div>
      )}
    </div>
  );
}

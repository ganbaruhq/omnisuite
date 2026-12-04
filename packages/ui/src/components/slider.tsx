import * as React from "react";
import * as SliderPrimitive from "@ui-sdk/react/slider";
import { cn } from "cn";
import {
  sliderClasses,
  sliderControlClasses,
  sliderTrackClasses,
  sliderRangeClasses,
  sliderThumbClasses,
} from "@omnisuite/ui/lib/recipes/slider";

function Slider({
  className,
  defaultValue,
  value,
  min = 0,
  max = 100,
  ...props
}: React.ComponentProps<typeof SliderPrimitive.Slider>) {
  const _values = Array.isArray(value)
    ? value
    : Array.isArray(defaultValue)
      ? defaultValue
      : [min, max];

  return (
    <SliderPrimitive.Slider
      className={cn(sliderClasses, className)}
      data-slot="slider"
      {...(defaultValue === undefined ? {} : { defaultValue })}
      {...(value === undefined ? {} : { value })}
      min={min}
      max={max}
      thumbAlignment="edge"
      {...props}
    >
      <SliderPrimitive.SliderControl className={sliderControlClasses}>
        <SliderPrimitive.SliderTrack data-slot="slider-track" className={sliderTrackClasses}>
          <SliderPrimitive.SliderIndicator
            data-slot="slider-range"
            className={sliderRangeClasses}
          />
        </SliderPrimitive.SliderTrack>
        {Array.from({ length: _values.length }, (_, index) => (
          <SliderPrimitive.SliderThumb
            data-slot="slider-thumb"
            key={index}
            index={index}
            className={sliderThumbClasses}
          />
        ))}
      </SliderPrimitive.SliderControl>
    </SliderPrimitive.Slider>
  );
}

export { Slider };

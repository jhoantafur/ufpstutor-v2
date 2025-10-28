"use client";
import * as React from 'react';

interface CheckboxProps extends React.InputHTMLAttributes<HTMLInputElement> {
  checked: boolean;
  onCheckedChange: () => void;
}

export const Checkbox: React.FC<CheckboxProps> = ({ checked, onCheckedChange, className='', ...rest }) => {
  return (
    <input
      type="checkbox"
      className={"h-4 w-4 rounded border border-gray-300 accent-primary cursor-pointer " + className}
      checked={checked}
      onChange={onCheckedChange}
      {...rest}
    />
  );
};